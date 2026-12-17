import { FaTwitter, FaDiscord, FaTelegram } from 'react-icons/fa';
import { SiFurrynetwork, SiBluesky } from 'react-icons/si';
import JinxxyIcon from "../assets/icons/JinxxyIcon";
import kettuPromo from '../assets/images/kettuPromo.jpg';
import xmasSale2026 from '../assets/images/xmassale2026.jpg';
import Announcement from '../components/Announcement';

// 31 Dec 2026 23:59 Finnish time (EET, UTC+2)
const XMAS_SALE_END = new Date('2026-12-31T23:59:00+02:00');

const announcements = {
  xmasSale: {
    bannerImage: xmasSale2026,
    title: "Christmas Sale",
    description: "Store wide sale on Jinxxy until December 31st!",
    linkHref: "https://jinxxy.com/Marakusa",
    linkText: "Jinxxy",
  },
  kettu: {
    bannerImage: kettuPromo,
    title: "Kettu - VRChat avatar",
    description: "The latest avatar base on Jinxxy!",
    linkHref: "https://jinxxy.com/Marakusa/thekettu",
    linkText: "Jinxxy",
  },
};

function Home() {
  const announcement = new Date() < XMAS_SALE_END ? announcements.xmasSale : announcements.kettu;

  const links = [
    {
      href: "https://x.com/Marakusa_",
      element: <FaTwitter />
    },
    {
      href: "https://bsky.app/profile/marakusa.me",
      element: <SiBluesky />
    },
    {
      href: "https://discord.gg/47SrTE3Spw",
      element: <FaDiscord />
    },
    {
      href: "https://t.me/marakusa_art",
      element: <FaTelegram />
    },
    {
      href: "https://www.furaffinity.net/user/marakusa",
      element: <SiFurrynetwork />
    },
    {
      href: "https://jinxxy.com/Marakusa",
      element: <JinxxyIcon />
    },
  ];

  return (
    <div className="content">
        <Announcement {...announcement} />
        <div className="flex gap-6 text-3xl w-fit mx-auto my-6">
            {links.map((link, index) =>
                <a key={index} href={link.href} target="blank" className="icon-link text-5xl">{link.element}</a>
            )}
        </div>
    </div>
  );
}

export default Home;