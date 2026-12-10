import { describe, expect, it } from 'vitest';
import { githubConfig } from '../netlify/lib/storage';

describe('configuración de GitHub del panel', () => {
  it('lee los valores normales', () => {
    expect(
      githubConfig({
        GITHUB_TOKEN: 'github_pat_abc',
        GITHUB_REPO: 'usuario/repo',
        GITHUB_BRANCH: 'main',
      }),
    ).toEqual({ token: 'github_pat_abc', repo: 'usuario/repo', branch: 'main' });
  });

  it('tolera valores pegados con el nombre, comillas, espacios o la URL completa', () => {
    expect(
      githubConfig({
        GITHUB_TOKEN: ' GITHUB_TOKEN=github_pat_abc\n',
        GITHUB_REPO: '"https://github.com/usuario/repo.git"',
        GITHUB_BRANCH: ' ',
      }),
    ).toEqual({ token: 'github_pat_abc', repo: 'usuario/repo', branch: 'main' });
  });
});
