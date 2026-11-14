import { Link } from 'react-router-dom';

// Portada provisoria: la reemplaza la landing de N-107.
export default function HomePage() {
  return (
    <main className="contenedor">
      <h1>Código a Voluntad</h1>
      <p>Esta página está en construcción.</p>
      {import.meta.env.DEV && (
        <p>
          <Link to="/catalogo">Ver el catálogo de componentes</Link>
        </p>
      )}
    </main>
  );
}
