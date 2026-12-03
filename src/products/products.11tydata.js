// Produtos = só dados (Lilian, 03/12/2026): não geram página própria. Aparecem em /printables/ (âncora #<arquivo>) e nas caixas de CTA dos posts.
export default {
  eleventyComputed: {
    layout: () => false,
    permalink: () => false,
  },
};
