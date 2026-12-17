import indexHtml from '../../index.html?raw';
import { THEMES, THEME_STORAGE_KEY } from './theme.ts';

// index.html applies the saved theme before React loads, so it repeats the theme list.
describe('the inline theme script in index.html', () => {
  it('knows every theme', () => {
    const list = /\^\(([a-z|]+)\)\$/.exec(indexHtml)?.[1]?.split('|');
    expect(list?.sort()).toEqual(THEMES.map((theme) => theme.id).sort());
  });

  it('uses the same storage key', () => {
    expect(indexHtml).toContain(`'${THEME_STORAGE_KEY}'`);
  });
});
