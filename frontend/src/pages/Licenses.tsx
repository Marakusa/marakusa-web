import { useAuth } from '../context/auth';
import { Spinner } from '../components/Spinner';
import LinkText from '../components/LinkText';
import type { LicenseType } from '../interfaces/License';
import { useState, useEffect } from 'react';
import RedeemLicenseForm from '../components/RedeemLicenseForm';
import { apiFetch } from '../utils/api';

function Licenses() {
    const { user, isLoading, authError } = useAuth();

    const [licenses, setLicenses] = useState<LicenseType[]>([]);
    const [isLoadingLicenses, setIsLoadingLicenses] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [redeeming, setRedeeming] = useState(false);
    const [redeemError, setRedeemError] = useState<string | null>(null);

    useEffect(() => {
        if (!user) return;
        const fetchLicenses = async () => {
            setIsLoadingLicenses(true);
            setError(null);
            try {
                setLicenses(await apiFetch<LicenseType[]>('/api/licenses', {
                    headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` },
                }));
            } catch (err) {
                setError(err instanceof Error ? err.message : 'Failed to fetch licenses');
            } finally {
                setIsLoadingLicenses(false);
            }
        };
        fetchLicenses();
    }, [user]);

    const redeemLicense = async (licenseKey: string) => {
        setRedeeming(true);
        setRedeemError(null);
        try {
            const data = await apiFetch<LicenseType>('/api/licenses/redeem', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`,
                },
                body: JSON.stringify({ license_key: licenseKey }),
            });
            setLicenses(prev => [...prev, data]);
        } catch (err) {
            setRedeemError(err instanceof Error ? err.message : 'Failed to redeem license');
        } finally {
            setRedeeming(false);
        }
    };

    return (
        <div className="content text-left grow">
            <h1>Licenses</h1>
            {(isLoading || isLoadingLicenses) && <Spinner />}
            {authError && <p>Your session could not be verified. Please try again later.</p>}
            {error && <p>{error}</p>}
            {!isLoading && !isLoadingLicenses && !error && !authError && 
                (!user ? (
                    <p>Seems like you are not logged in. Please <LinkText href="/api/auth/login">log in</LinkText> to view your licenses.</p>
                ) : (
                    <>
                        <div className="mb-4">
                            <RedeemLicenseForm onRedeem={redeemLicense} redeeming={redeeming} redeemError={redeemError} />
                        </div>

                        {licenses.length === 0 ? (
                            <p>No licenses found. Redeem a license key above to add your products.</p>
                        ) : (
                            <div className="flex flex-col gap-0 w-full">
                                {licenses.map(license => (
                                    <a key={license._id}

                                    target="_blank" rel="noopener noreferrer"
                                    className="text-left flex items-center hover:bg-red-400/10 rounded-2xl p-2">
                                        <img src={license.internal_product_id.thumbnail_url}
                                            alt={license.internal_product_id.name}
                                            className="rounded-2xl w-14 h-14" />
                                        <div className="px-3 pt-2 flex gap-3 items-center">
                                            <h2 className="font-extrabold">{license.internal_product_id.name}</h2>
                                            <p className="text-sm opacity-70">{license.license_key}</p>
                                        </div>
                                    </a>
                                ))}
                            </div>
                        )}
                    </>
                    )
                )
            }
        </div>
    );
}

export default Licenses;