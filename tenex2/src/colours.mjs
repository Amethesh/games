const red = [['#f2433f', '#ff8a2c'], ['#ff6b2c', '#ffa52e']], gold = [['#ff7a1a', '#ffb52e'], ['#ff9d1f', '#ffcb45']];
const c = (key, name, note, bg, L, [Y, YS, YH], [V, V2], T, [F1, F2]) => ({ key, name, note, bg, p: { L, Y, YS, YH, V, V2, T, F1, F2 } });
export const colours = [
  c('emerald', 'Emerald', 'Classic sun yellow, bright green cape, white gloves.', '#dff5e6', '#0e3b2e', ['#ffd23c', '#fbab25', '#fff6bd'], ['#12a866', '#0b7f4c'], '#ffffff', red),
  c('lime', 'Lemon and lime', 'Pale lemon face, lime cape, deep green gloves.', '#eef8d2', '#23401a', ['#ffec5c', '#f7cd2e', '#fffbd6'], ['#7cc61d', '#5a9c0f'], '#168a4f', gold),
  c('forest', 'Forest and gold', 'Rich golden face, dark green cape, cream gloves.', '#f8edcf', '#12302a', ['#ffc021', '#f0930f', '#ffeaa0'], ['#0f6b4c', '#094a34'], '#fff0c4', gold),
  c('mint', 'Mint', 'Soft butter yellow, mint cape, coral gloves.', '#dcf6ef', '#134044', ['#ffde6b', '#f9b94a', '#fff9d8'], ['#2cc9a0', '#179b7a'], '#ff6f5b', red),
  c('blue', 'Sky blue', 'Bright yellow face, blue cape, white gloves.', '#dcecff', '#13294f', ['#ffdc2e', '#fbb01c', '#fff8bd'], ['#1f7fe8', '#145fb8'], '#ffffff', red),
  c('red', 'Hero red', 'Amber face, red cape, golden flames, green gloves.', '#ffe6da', '#43151a', ['#ffcb33', '#f79c1c', '#fff0b0'], ['#e5383b', '#b3202a'], '#14a06a', gold),
];
