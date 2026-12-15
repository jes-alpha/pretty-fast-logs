import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from './App.tsx';

async function pasteAndFormat(text: string) {
  const user = userEvent.setup();
  render(<App />);
  // paste() rather than type(): type() treats { and [ as special keys.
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

  it('searches and filters by level', async () => {
    const user = await pasteAndFormat(
      [
        '2026-03-01 10:15:00 INFO Server started',
        '2026-03-01 10:15:01 WARN Disk almost full',
        '2026-03-01 10:15:02 ERROR Payment failed',
      ].join('\n'),
    );
    const list = await screen.findByRole('list', { name: 'Log entries' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(3);

    await user.type(screen.getByRole('searchbox', { name: 'Search logs' }), 'disk');
    expect(await screen.findByText('1 of 3 entries')).toBeInTheDocument();
    expect(within(list).getByText('Disk').tagName).toBe('MARK');

    await user.clear(screen.getByRole('searchbox', { name: 'Search logs' }));
    await user.click(screen.getByRole('button', { name: /^info/i }));
    expect(await screen.findByText('2 of 3 entries')).toBeInTheDocument();
    expect(within(list).queryByText('Server started')).not.toBeInTheDocument();
  });

  it('focuses search when "/" is pressed', async () => {
    const user = await pasteAndFormat('INFO a');
    await screen.findByRole('list', { name: 'Log entries' });
    (document.activeElement as HTMLElement | null)?.blur();

    await user.keyboard('/');
    expect(screen.getByRole('searchbox', { name: 'Search logs' })).toHaveFocus();
  });

  it('flags an invalid regular expression instead of failing', async () => {
    const user = await pasteAndFormat('INFO a\nINFO b');
    await user.click(await screen.findByRole('button', { name: 'Use regular expression' }));
    await user.type(screen.getByRole('searchbox', { name: 'Search logs' }), '(');

    expect(screen.getByRole('searchbox', { name: 'Search logs' })).toHaveAttribute(
      'aria-invalid',
      'true',
    );
    expect(screen.getByText('2 entries')).toBeInTheDocument();
  });

  it('switches between dark and light themes', async () => {
    const user = userEvent.setup();
    render(<App />);
    expect(document.documentElement).toHaveClass('dark');

    await user.click(screen.getByRole('button', { name: 'Switch to light theme' }));
    expect(document.documentElement).not.toHaveClass('dark');

    await user.click(screen.getByRole('button', { name: 'Switch to dark theme' }));
    expect(document.documentElement).toHaveClass('dark');
  });

  it('links to GitHub issues for feedback without sending any log text', async () => {
    await pasteAndFormat('{"msg":"secret-token-123"}');

    const links = [
      screen.getByRole('link', { name: 'Report a bug' }),
      screen.getByRole('link', { name: 'Suggest a feature' }),
      screen.getByRole('link', { name: 'Request a log format' }),
      await screen.findByRole('link', { name: 'Not parsed right?' }),
    ];
    for (const link of links) {
      expect(link.getAttribute('href')).toMatch(
        /^https:\/\/github\.com\/jes-alpha\/prettyLog\/issues\/new\?/,
      );
      expect(link.getAttribute('href')).not.toContain('secret');
    }
  });
});
