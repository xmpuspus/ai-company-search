import { fireEvent, render, screen } from '@testing-library/react';
import axios from 'axios';
import App from './App';

jest.mock('axios', () => ({ post: jest.fn() }));

function search(name) {
  fireEvent.change(screen.getByRole('textbox'), { target: { value: name } });
  const button = screen.getByRole('button', { name: 'Search' });
  fireEvent.click(button);
  expect(button).toBeDisabled();
  expect(screen.getByRole('progressbar')).toBeInTheDocument();
  expect(axios.post).toHaveBeenLastCalledWith(
    'http://localhost:8000/search_company/', { company_name: name }
  );
}

test('searches and restores a previous result without another request', async () => {
  axios.post.mockResolvedValueOnce({ data: { City: 'Cebu' } })
    .mockResolvedValueOnce({ data: { City: 'Davao' } });
  render(<App />);
  expect(screen.getByRole('heading', { name: 'AI Company Searcher' })).toBeInTheDocument();
  expect(screen.getByText('No search history')).toBeInTheDocument();

  search('Example One');
  expect(await screen.findByText('Cebu')).toBeInTheDocument();
  search('Example Two');
  expect(await screen.findByText('Davao')).toBeInTheDocument();
  expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Example One' }));
  expect(screen.getByText('Cebu')).toBeInTheDocument();
  expect(screen.queryByText('Davao')).not.toBeInTheDocument();
  expect(axios.post).toHaveBeenCalledTimes(2);
});

test('reports failed searches and leaves history empty and search enabled', async () => {
  axios.post.mockRejectedValueOnce(new Error('offline'));
  render(<App />);
  search('Example Three');
  expect(await screen.findByText('Failed fetching data. Please try again.')).toBeInTheDocument();
  expect(screen.getByText('No search history')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Search' })).toBeEnabled();
  expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
});
