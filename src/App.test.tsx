import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from './App.tsx';

async function pasteAndFormat(text: string) {
  const user = userEvent.setup();
  render(<App />);
  // fireEvent-style paste keeps special characters like { and [ literal.
  await user.click(screen.getByLabelText('Log text'));
  await user.paste(text);
  await user.click(screen.getByRole('button', { name: 'Format' }));
  return user;
}

describe('App', () => {
  it('renders the app title and the privacy note', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: 'Pretty Fast Logs' })).toBeInTheDocument();
    expect(screen.getByText(/never leave your browser/)).toBeInTheDocument();
  });

  it('formats pasted JSON lines', async () => {
    await pasteAndFormat(
      '{"level":"error","msg":"payment failed","orderId":42}\n{"level":"info","msg":"retrying"}',
    );

    expect(await screen.findByText('JSON lines')).toBeInTheDocument();
    const list = screen.getByRole('list', { name: 'Log entries' });
    expect(within(list).getByText('payment failed')).toBeInTheDocument();
    expect(within(list).getByText('orderId=42')).toBeInTheDocument();
    expect(within(list).getByText('error')).toBeInTheDocument();
  });

  it('expands an entry to show its fields and stack trace', async () => {
    const user = await pasteAndFormat(
      '2026-03-01 10:15:00 ERROR Boom\n    at handler (server.js:1:1)\n2026-03-01 10:15:01 INFO ok',
    );

    const row = await screen.findByRole('button', { name: /Boom/ });
    expect(row).toHaveAttribute('aria-expanded', 'false');
    await user.click(row);

    expect(row).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getAllByText(/at handler/).length).toBeGreaterThan(0);
  });

  it('asks for input when nothing was pasted', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Format' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Paste some log text');
  });

  it('loads a sample log and can start over', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'logfmt' }));

    expect(await screen.findByText('worker started')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'New log' }));
    expect(screen.getByLabelText('Log text')).toBeInTheDocument();
  });

  it('opens a file', async () => {
    const user = userEvent.setup();
    render(<App />);
    const file = new File(['level=warn msg="disk almost full" disk=sda1'], 'app.log');
    await user.upload(screen.getByTestId('file-input'), file);

    expect(await screen.findByText('disk almost full')).toBeInTheDocument();
  });
});
