export const onRequest: PagesFunction = async (context) => {
  return context.env.ASSETS.fetch(new URL('/admin.html', context.request.url));
};
