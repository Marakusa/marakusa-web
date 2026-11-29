import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import type { ProductType } from '../../interfaces/Product';
import { parseCurrency } from '../../utils/currency';
import { Spinner } from '../../components/Spinner';
import { apiFetch } from '../../utils/api';

const DashboardProducts: React.FC = () => {
    const navigate = useNavigate();
    
    const [products, setProducts] = useState<ProductType[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchProducts = async () => {
            try {
                const productsData = await apiFetch<ProductType[]>('/api/store/products', {
                    headers: {
                        'Authorization': `Bearer ${localStorage.getItem('token')}`
                    }
                });
                setProducts(productsData);
            } catch (err) {
                setError(err instanceof Error ? err.message : 'Failed to fetch products');
            } finally {
                setIsLoading(false);
            }
        };
        fetchProducts();
    }, []);

    return (
        <div className="content text-left grow">
            <h2>Products</h2>
            {isLoading ? (
                <Spinner />
            ) : error ? (
                <p>{error}</p>
            ) : (
                <table>
                    <thead>
                        <tr>
                            <th></th>
                            <th>Product ID</th>
                            <th>Name</th>
                            <th>Price</th>
                            <th>Category</th>
                            <th>URL</th>
                            <th>Visible</th>
                            <th>Discord Role</th>
                        </tr>
                    </thead>
                    <tbody>
                        {products.map(product => (
                            <tr key={product._id} onClick={() => navigate(`/dashboard/products/${product._id}`)} className="cursor-pointer">
                                <td><img src={product.thumbnail_url} width="50" height="50" /></td>
                                <td>{product.jinxxy_product_id}</td>
                                <td>{product.name}</td>
                                <td>{parseCurrency(product.price, product.currency)}</td>
                                <td>{product.category}</td>
                                <td><a href={product.jinxxy_product_url} target="_blank" rel="noopener noreferrer">Link</a></td>
                                <td>{product.visible ? 'Published' : 'Unpublished'}</td>
                                <td>{product.discord_role_name ?? '-'}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}
        </div>
    );
};

export default DashboardProducts;