import { useEffect, useState } from 'react';
import axios from 'axios';
import './catalogo.css';

export default function Catalogo({ cooperativaId }: any) {
  const [productos, setProductos] = useState([]);
  const [carrito, setCarrito] = useState<any[]>([]);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    axios.get(`/api/productos?coop=${cooperativaId}`).then((res) => setProductos(res.data));
  }, []);

  function agregar(p: any) {
    setCarrito([...carrito, p]);
    setTotal(total + p.precio);
  }

  return (
    <div className="catalog-grid">
      {productos.map((p: any, i) => (
        <div key={i} className="product-card" onClick={() => agregar(p)}>
          <img src={p.foto} />
          <h3>{p.nombre}</h3>
          <span>${p.precio}</span>
        </div>
      ))}
      <p>Total: ${total}</p>
    </div>
  );
}
