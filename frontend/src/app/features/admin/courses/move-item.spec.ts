import { moveItem } from './move-item';

describe('moveItem', () => {
  const list = ['a', 'b', 'c'];

  it('monte un élément d’un cran', () => {
    expect(moveItem(list, 2, -1)).toEqual(['a', 'c', 'b']);
  });

  it('descend un élément d’un cran', () => {
    expect(moveItem(list, 0, 1)).toEqual(['b', 'a', 'c']);
  });

  it('ne fait rien si le déplacement sort de la liste', () => {
    expect(moveItem(list, 0, -1)).toEqual(list);
    expect(moveItem(list, 2, 1)).toEqual(list);
  });

  it('ne modifie jamais la liste d’origine (renvoie une copie)', () => {
    moveItem(list, 0, 1);
    expect(list).toEqual(['a', 'b', 'c']);
  });
});
