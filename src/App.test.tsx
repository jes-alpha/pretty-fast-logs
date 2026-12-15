import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import springBootLog from './test/fixtures/spring-boot.log?raw';
import { App } from './App.tsx';

async function pasteLog(text: string) {
  const user = userEvent.setup();
  render(<App />);
  // paste() rather than type(): type() treats { and [ as special keys.
  await user.click(screen.getByLabelText('Log text'));
  await user.paste(text);
  const list = await screen.findByRole('list', { name: 'Log entries' });
  return { user, list };
}

const searchBox = () => screen.getByRole('searchbox', { name: 'Search logs' });

describe('App', () => {
  afterEach(() => {
    localStorage.clear();
  });

  it('starts with the input on the left and an introduction on the right', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: 'Pretty Fast Logs' })).toBeInTheDocument();
    expect(screen.getByLabelText('Log text')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Make your logs readable' })).toBeInTheDocument();
    expect(screen.getAllByText(/never (leave your browser|uploaded)/).length).toBeGreaterThan(0);
  });

  it('parses as you paste, with no button to press', async () => {
    const { list } = await pasteLog(
      '{"level":"error","msg":"payment failed","orderId":42}\n{"level":"info","msg":"retrying"}',
    );

    const parsed = screen.getByRole('region', { name: 'Parsed entries' });
    expect(within(parsed).getByText('JSON lines')).toBeInTheDocument();
    expect(within(list).getByText('payment failed')).toBeInTheDocument();
    expect(within(list).getByText('orderId')).toBeInTheDocument();
    expect(screen.getByText(/^2 lines, \d+ chars$/)).toBeInTheDocument();
  });

  it('shows Spring Boot threads, loggers, JSON payloads and stack traces', async () => {
    const { list } = await pasteLog(springBootLog);

    expect(screen.getByText('8 entries')).toBeInTheDocument();
    expect(screen.getByText('Java / Spring')).toBeInTheDocument();
    expect(within(list).getAllByText('nio-8080-exec-1').length).toBeGreaterThan(0);
    expect(within(list).getByText('c.e.order.service.UserService')).toBeInTheDocument();
    // The session user and the checkout payload.
    expect(within(list).getAllByText('JSON object (4 keys)')).toHaveLength(2);
    expect(within(list).getByText('Stack trace (12 lines)')).toBeInTheDocument();
  });

  it('can turn Pretty JSON off and switch to the compact view', async () => {
    const { user, list } = await pasteLog(springBootLog);

    await user.click(screen.getByRole('button', { name: /Pretty JSON/ }));
    expect(within(list).queryByText(/^JSON object/)).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Compact' }));
    const row = within(list).getByRole('button', { name: /Payment authorization failed/ });
    expect(row).toHaveAttribute('aria-expanded', 'false');
    await user.click(row);
    expect(row).toHaveAttribute('aria-expanded', 'true');
    expect(within(list).getByText('Stack trace (12 lines)')).toBeInTheDocument();
  });

  it('shows HTTP requests with a filterable header table', async () => {
    const { user, list } = await pasteLog(
      'INFO POST https://api.example.com/v1/users headers: [host:"api.example.com", accept:"*/*"]',
    );

    expect(within(list).getByText('https://api.example.com/v1/users')).toBeInTheDocument();
    expect(within(list).getByText('Headers (2)')).toBeInTheDocument();
    await user.type(within(list).getByRole('searchbox', { name: 'Filter headers' }), 'acc');
    expect(within(list).queryByText('host')).not.toBeInTheDocument();
    expect(within(list).getByText('accept')).toBeInTheDocument();
  });

  it('loads a sample from the introduction and clears it again', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'logfmt' }));

    expect(await screen.findByText('worker started')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Clear' }));
    expect(
      await screen.findByRole('heading', { name: 'Make your logs readable' }),
    ).toBeInTheDocument();
  });

  it('opens a file', async () => {
    const user = userEvent.setup();
    render(<App />);
    const file = new File(['level=warn msg="disk almost full" disk=sda1'], 'app.log');
    await user.upload(screen.getByTestId('file-input'), file);

    expect(await screen.findByText('disk almost full')).toBeInTheDocument();
  });

  it('clears old results when the input is too large', async () => {
    const { user } = await pasteLog('INFO hello');
    await user.paste('x'.repeat(10 * 1024 * 1024 + 1)); // added to the text already there

    expect(await screen.findByRole('alert')).toHaveTextContent('The limit is 10.0 MB');
    expect(screen.queryByRole('list', { name: 'Log entries' })).not.toBeInTheDocument();
  });

  it('searches and filters by level', async () => {
    const { user, list } = await pasteLog(
      [
        '2026-03-01 10:15:00 INFO Server started',
        '2026-03-01 10:15:01 WARN Disk almost full',
        '2026-03-01 10:15:02 ERROR Payment failed',
      ].join('\n'),
    );
    expect(within(list).getAllByRole('listitem')).toHaveLength(3);

    await user.type(searchBox(), 'disk');
    expect(await screen.findByText('1 of 3 entries')).toBeInTheDocument();
    expect(within(list).getByText('Disk').tagName).toBe('MARK');

    await user.clear(searchBox());
    await user.click(screen.getByRole('button', { name: /^info/i }));
    expect(await screen.findByText('2 of 3 entries')).toBeInTheDocument();
    expect(within(list).queryByText('Server started')).not.toBeInTheDocument();
  });

  it('focuses search when "/" is pressed', async () => {
    const { user } = await pasteLog('INFO a');
    (document.activeElement as HTMLElement | null)?.blur();

    await user.keyboard('/');
    expect(searchBox()).toHaveFocus();
  });

  it('flags an invalid regular expression instead of failing', async () => {
    const { user } = await pasteLog('INFO a\nINFO b');
    await user.click(screen.getByRole('button', { name: 'Use regular expression' }));
    await user.type(searchBox(), '(');

    expect(searchBox()).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText('2 entries')).toBeInTheDocument();
  });

  it('switches colour themes from the picker', async () => {
    const user = userEvent.setup();
    render(<App />);
    expect(document.documentElement).toHaveClass('dark');

    await user.click(screen.getByRole('button', { name: /Colour theme/ }));
    await user.click(screen.getByRole('menuitemradio', { name: /Dracula/ }));
    expect(document.documentElement.dataset.theme).toBe('dracula');
    expect(document.documentElement).toHaveClass('dark');

    await user.click(screen.getByRole('button', { name: /Colour theme/ }));
    await user.click(screen.getByRole('menuitemradio', { name: /Light/ }));
    expect(document.documentElement).not.toHaveClass('dark');
  });

  it('works the theme menu with the keyboard', async () => {
    const user = userEvent.setup();
    render(<App />);
    const trigger = screen.getByRole('button', { name: /Colour theme/ });

    trigger.focus();
    await user.keyboard('{Enter}');
    expect(screen.getByRole('menuitemradio', { name: /Midnight/ })).toHaveFocus();
    await user.keyboard('{ArrowDown}{ArrowDown}');
    expect(screen.getByRole('menuitemradio', { name: /Dracula/ })).toHaveFocus();
    await user.keyboard('{End}');
    expect(screen.getByRole('menuitemradio', { name: /Light/ })).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it('can hide and show the raw log', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Hide raw log' }));
    expect(screen.queryByLabelText('Log text')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Show raw log' })).toHaveFocus();
    await user.click(screen.getByRole('button', { name: 'Show raw log' }));
    expect(screen.getByLabelText('Log text')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Hide raw log' })).toHaveFocus();
  });

  it('links to GitHub issues for feedback without sending any log text', async () => {
    await pasteLog('{"msg":"secret-token-123"}');

    const links = [
      screen.getByRole('link', { name: 'Report a bug' }),
      screen.getByRole('link', { name: 'Suggest a feature' }),
      screen.getByRole('link', { name: 'Request a log format' }),
      screen.getByRole('link', { name: 'Not parsed right?' }),
    ];
    for (const link of links) {
      expect(link.getAttribute('href')).toMatch(
        /^https:\/\/github\.com\/jes-alpha\/prettyLog\/issues\/new\?/,
      );
      expect(link.getAttribute('href')).not.toContain('secret');
    }
  });
});
