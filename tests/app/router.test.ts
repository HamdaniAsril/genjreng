import { matchRoute, type Route } from '../../src/app/router';
const r = (pattern: string): Route => ({ pattern, load: async () => ({ mount: () => () => {} }) });
const routes = [r('#/'), r('#/chord/:name'), r('#/genjreng/pola/:pattern'), r('#/genjreng/rangkaian')];
test('empty hash matches root', () => expect(matchRoute(routes, '')?.route.pattern).toBe('#/'));
test('extracts params', () => expect(matchRoute(routes, '#/chord/Em')?.params).toEqual({ name: 'Em' }));
test('static route without params', () => expect(matchRoute(routes, '#/genjreng/rangkaian')?.params).toEqual({}));
test('unknown route is null', () => expect(matchRoute(routes, '#/tidak-ada')).toBeNull());
test('trailing slash tolerated', () => expect(matchRoute(routes, '#/chord/Am/')?.params).toEqual({ name: 'Am' }));
