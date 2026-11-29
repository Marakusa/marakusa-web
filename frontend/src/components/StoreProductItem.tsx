import type { ProductType } from '../interfaces/Product';
import { parseCurrency } from '../utils/currency';

function StoreProductItem({ product }: { product: ProductType }) {
    return (
        <div 
            onClick={() => window.open(product.jinxxy_product_url, '_blank')}
            className="cursor-pointer text-left hover:underline">
            <img src={product.thumbnail_url} alt="Thumbnail" className="mb-2 rounded-2xl" />
            <div className="px-1 py-1 pb-3 flex flex-col justify-between">
                <h2 className="font-extrabold">{product.name}</h2>
                <p className="currency">{parseCurrency(product.price, product.currency)}</p>
            </div>
        </div>
    );
}

export default StoreProductItem;
