const { License } = require('../models/licenseModels');
const { Product } = require('../models/productModels');
const { Profile } = require('../models/profileModels');
const { getJinxxyLicense } = require('../services/jinxxy');
const { notifyLicenseChange } = require('../services/hankiBot');
const { hashLicenseKey, maskLicenseKey } = require('../utils/licenseUtils');

const LICENSE_PRODUCT_FIELDS = 'jinxxy_product_id name thumbnail_url jinxxy_product_url discord_role_name';

// Bot users may not have a profile yet (they never logged in on the website)
const findBotProfile = (req) => Profile.findOne({ discord_id: req.params.discordId });

// Website login later finds this profile by Discord ID and fills in the username and avatar
const findOrCreateBotProfile = (req) => Profile.findOneAndUpdate(
    { discord_id: req.params.discordId },
    { $setOnInsert: { discord_id: req.params.discordId } },
    { upsert: true, returnDocument: 'after' },
);

const findWebProfile = async (req, res) => {
    const profile = await Profile.findById(req.user.profileId);
    if (!profile) {
        console.error('Profile not found');
        res.status(404).json({ message: 'Profile not found' });
        return null;
    }
    return profile;
};

const getLicensesForUser = async (req, res) => {
    try {
        let profile;
        if (req.params.discordId) {
            profile = await findBotProfile(req);
            if (!profile) return res.json([]);
        } else {
            profile = await findWebProfile(req, res);
            if (!profile) return;
        }

        const licenses = await License.find({ user_id: profile._id })
            .populate('internal_product_id', LICENSE_PRODUCT_FIELDS);
        res.json(licenses.map(license => ({
            ...license.toObject(),
            license_key: license.license_key_hint,
        })));
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ message: error.message });
    }
};

const redeemLicense = async (req, res) => {
    const licenseKey = typeof req.body?.license_key === 'string' ? req.body.license_key.trim() : '';
    if (!licenseKey) {
        console.error('License key is required');
        return res.status(400).json({ message: 'A license key is required' });
    }

    try {
        const hashedLicenseKey = hashLicenseKey(licenseKey);

        let profile;
        if (!req.params.discordId) {
            profile = await findWebProfile(req, res);
            if (!profile) return;
        }

        if (await License.exists({ license_key: hashedLicenseKey })) {
            console.error('License already redeemed');
            return res.status(409).json({ message: 'License already redeemed' });
        }

        const licenseData = await getJinxxyLicense(licenseKey);
        const productId = licenseData?.inventory_item?.item?.id;
        if (!licenseData || licenseData.key !== licenseKey || !productId) {
            console.error('Invalid license key');
            return res.status(400).json({ message: 'Invalid license key' });
        }

        if (licenseData.order?.payment_status === 'REFUNDED') {
            console.error('License is not eligible for redemption');
            return res.status(400).json({ message: 'License is not eligible for redemption' });
        }

        const product = await Product.findOne({ jinxxy_product_id: String(productId) });
        if (!product) {
            console.error('License product is not available');
            return res.status(400).json({ message: 'License product is not available' });
        }

        // Created only once the key is known to be valid, so failed attempts leave no empty profiles
        profile ??= await findOrCreateBotProfile(req);

        const license = await License.create({
            user_id: profile._id,
            license_key: hashedLicenseKey,
            license_key_hint: maskLicenseKey(licenseKey),
            internal_product_id: product._id,
            product_id: String(productId),
        });
        // Website redeems only: the bot route already syncs roles right after its own redeem.
        // Not awaited, so the bot can never slow down or fail this response.
        if (req.user?.profileId && !req.params?.discordId) {
            notifyLicenseChange(profile.discord_id);
        }
        await license.populate('internal_product_id', LICENSE_PRODUCT_FIELDS);
        res.status(201).json({
            ...license.toObject(),
            license_key: license.license_key_hint,
        });
    } catch (error) {
        if (error.code === 11000) {
            console.error('License already redeemed');
            return res.status(409).json({ message: 'License already redeemed' });
        }
        console.error(error.message);
        res.status(error.statusCode || 500).json({ message: error.message });
    }
};

module.exports = { getLicensesForUser, redeemLicense };