import React from 'react';
import { Product } from '../types';

interface ProductListProps {
  products: Product[];
}

const ProductList: React.FC<ProductListProps> = ({ products }) => {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 p-4">
      {products.map((product) => (
        <div key={product.id} className="bg-white rounded-xl shadow-md hover:shadow-lg transition-shadow overflow-hidden border border-slate-100">
          <div className="h-48 w-full bg-slate-200 relative">
             <img 
               src={product.image} 
               alt={product.name} 
               className="w-full h-full object-cover"
             />
             <div className="absolute top-0 right-0 bg-red-500 text-white text-xs font-bold px-2 py-1 m-2 rounded">
               50% OFF
             </div>
          </div>
          <div className="p-4">
            <h3 className="text-lg font-bold text-slate-800">{product.name}</h3>
            <p className="text-sm text-slate-500 mt-1">{product.description}</p>
            <div className="mt-3 flex justify-between items-center">
              <span className="text-xl font-bold text-orange-600">₹{product.price}</span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

export default ProductList;
