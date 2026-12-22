import {PhoneArt, ControllerArt, TabletArt, isTabletModel, phoneArtFamily} from './device-art';
import {shopConsoleKind, shopConsolePhoto, type ShopConsoleItem} from './shop-console-kind';
import './shop-console-art.css';

export {shopConsoleKind, type ShopConsoleItem} from './shop-console-kind';

/** `small` is for thumbnails; `eager` for a picture visible on arrival or that may be printed. */
export function ShopConsoleArt({item, small = false, eager = false, className = '', label}: {item: ShopConsoleItem; small?: boolean; eager?: boolean; className?: string; label?: string}) {
  const name = item.model || '', brand = item.brand || '';
  const phoneFamily = phoneArtFamily(brand, name);
  const deviceClassName = `console-art shop-console-art${small ? ' small' : ''}${className ? ` ${className}` : ''}`;
  if (isTabletModel(name)) return <TabletArt device={{brand, model: name}} label={label} className={deviceClassName}/>;
  if (phoneFamily) return <PhoneArt device={{family: phoneFamily, model: name}} label={label} className={deviceClassName}/>;
  if (/joy.con|dualshock|dualsense|controller|manette|xbox elite|autre accessoire/i.test(name)) return <ControllerArt device={{family: brand === 'Sony' ? 'PlayStation' : brand === 'Nintendo' ? 'Nintendo' : 'Xbox', model: name}} label={label} className={deviceClassName}/>;

  const photo = `/console-${shopConsolePhoto(item)}`;
  return <img className={`rp-console-svg rp-console-photo ${deviceClassName}`} src={small ? `${photo}-320.webp` : `${photo}.webp`}
    srcSet={small ? undefined : `${photo}-320.webp 320w, ${photo}.webp 800w`} sizes={small ? undefined : '(max-width: 600px) 80vw, 385px'}
    width="320" height="220" alt={label || ''} loading={eager ? undefined : 'lazy'} decoding="async" data-console-kind={shopConsoleKind(item)}/>;
}
