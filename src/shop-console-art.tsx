import {devicePicture} from './device-picture-kind';
import {shopConsoleKind, shopConsolePhoto, type ShopConsoleItem} from './shop-console-kind';
import './shop-console-art.css';

export {shopConsoleKind, type ShopConsoleItem} from './shop-console-kind';

/** `small` is for thumbnails; `eager` for a picture visible on arrival or that may be printed. */
export function ShopConsoleArt({item, small = false, eager = false, className = '', label}: {item: ShopConsoleItem; small?: boolean; eager?: boolean; className?: string; label?: string}) {
  const device = devicePicture({brand: item.brand || '', model: item.model || ''});
  const photo = device ? `/device-${device}` : `/console-${shopConsolePhoto(item)}`;
  return <img className={`rp-console-svg rp-console-photo console-art shop-console-art${small ? ' small' : ''}${className ? ` ${className}` : ''}`} src={small ? `${photo}-320.webp` : `${photo}.webp`}
    srcSet={small ? undefined : `${photo}-320.webp 320w, ${photo}.webp 800w`} sizes={small ? undefined : '(max-width: 600px) 80vw, 385px'}
    width="320" height="220" alt={label || ''} loading={eager ? undefined : 'lazy'} decoding="async"
    {...(device ? {'data-device-picture': device} : {'data-console-kind': shopConsoleKind(item)})}/>;
}
