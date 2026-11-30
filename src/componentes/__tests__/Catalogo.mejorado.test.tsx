import { render, screen, fireEvent } from '@testing-library/react';
import axios from 'axios';
import Catalogo from '../Catalogo';

jest.mock('axios');

const getSimulado = axios.get as jest.Mock;

interface ProductoDePrueba {
  id: number;
  nombre: string;
  precio: number;
  foto: string;
}

const productosDePrueba: ProductoDePrueba[] = [
  { id: 1, nombre: 'Poncho de llama', precio: 45000, foto: '/fotos/poncho.jpg' },
  { id: 2, nombre: 'Queso de cabra', precio: 3500, foto: '/fotos/queso.jpg' },
];

beforeEach(() => {
  jest.clearAllMocks();
});

test('pide los productos de la cooperativa recibida', async () => {
  getSimulado.mockResolvedValue({ data: productosDePrueba });

  render(<Catalogo cooperativaId={3} />);

  await screen.findByText('Poncho de llama');
  expect(getSimulado).toHaveBeenCalledWith(expect.stringContaining('coop=3'));
});

test('muestra los productos con nombre e imagen accesible', async () => {
  getSimulado.mockResolvedValue({ data: productosDePrueba });

  render(<Catalogo cooperativaId={3} />);

  expect(await screen.findByText('Poncho de llama')).toBeTruthy();
  expect(screen.getByText('Queso de cabra')).toBeTruthy();
  expect(screen.getByAltText('Poncho de llama')).toBeTruthy();
});

test('al agregar productos el total suma sus precios', async () => {
  getSimulado.mockResolvedValue({ data: productosDePrueba });

  render(<Catalogo cooperativaId={3} />);

  fireEvent.click(await screen.findByText('Poncho de llama'));
  fireEvent.click(screen.getByText('Queso de cabra'));

  expect(screen.getByText('Total: $48500')).toBeTruthy();
});

test('si cambia la cooperativa vuelve a pedir los productos', async () => {
  getSimulado.mockResolvedValue({ data: productosDePrueba });

  const { rerender } = render(<Catalogo cooperativaId={3} />);
  await screen.findByText('Poncho de llama');

  rerender(<Catalogo cooperativaId={5} />);

  expect(getSimulado).toHaveBeenCalledTimes(2);
  expect(getSimulado).toHaveBeenLastCalledWith(expect.stringContaining('coop=5'));
});

test('muestra un estado de carga mientras espera la respuesta', () => {
  getSimulado.mockReturnValue(new Promise(() => {}));

  render(<Catalogo cooperativaId={3} />);

  expect(screen.getByText(/cargando/i)).toBeTruthy();
});

test('muestra un mensaje si la petición falla', async () => {
  getSimulado.mockRejectedValue(new Error('Network Error'));

  render(<Catalogo cooperativaId={3} />);

  expect(await screen.findByText(/no se pudieron cargar/i)).toBeTruthy();
});

test('muestra un mensaje si la cooperativa no tiene productos', async () => {
  getSimulado.mockResolvedValue({ data: [] });

  render(<Catalogo cooperativaId={3} />);

  expect(await screen.findByText(/no hay productos/i)).toBeTruthy();
});
