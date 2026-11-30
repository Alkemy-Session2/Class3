import { render, screen } from '@testing-library/react';
import axios from 'axios';
import Catalogo from '../Catalogo';

jest.mock('axios');

test('renderiza el catálogo', async () => {
  (axios.get as jest.Mock).mockResolvedValue({ data: [{ nombre: 'Poncho de llama', precio: 45000 }] });
  render(<Catalogo cooperativaId={3} />);
  expect(await screen.findByText('Poncho de llama')).toBeTruthy();
});
