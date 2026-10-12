/**
 * Renders all tab pages simultaneously but hides inactive ones with `display:none`.
 * This preserves filter state and query cache between tab switches.
 * Позиция прокрутки каждой вкладки запоминается и восстанавливается при возврате
 * (при уходе со вкладки страница схлопывается и браузер сбрасывает прокрутку в 0).
 */
import { useLayoutEffect } from 'react';
import { useLocation } from 'react-router-dom';
import Crews from '@/pages/Crews';
import Trips from '@/pages/Trips';
import Warehouse from '@/pages/Warehouse';
import Instructions from '@/pages/Instructions';
import Profile from '@/pages/Profile';

const TAB_ROUTES = [
  { path: '/', Component: Crews },
  { path: '/trips', Component: Trips },
  { path: '/warehouse', Component: Warehouse },
  { path: '/instructions', Component: Instructions },
  { path: '/profile', Component: Profile },
];

// Позиции прокрутки по вкладкам (живут, пока открыто приложение)
const scrollPositions = {};

export default function TabKeepAlive({ partner }) {
  const { pathname } = useLocation();
  const isTabRoute = TAB_ROUTES.some(r => r.path === pathname);

  // Пока вкладка активна — запоминаем, докуда пользователь доскроллил.
  // useLayoutEffect, чтобы слушатель снимался синхронно при уходе со вкладки,
  // до того как схлопнувшаяся страница пошлёт событие scroll со значением 0.
  useLayoutEffect(() => {
    if (!isTabRoute) return;
    const onScroll = () => { scrollPositions[pathname] = window.scrollY; };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [pathname, isTabRoute]);

  // При возврате на вкладку — восстанавливаем позицию
  useLayoutEffect(() => {
    if (!isTabRoute) return;
    window.scrollTo(0, scrollPositions[pathname] || 0);
  }, [pathname, isTabRoute]);

  return (
    <>
      {TAB_ROUTES.map(({ path, Component }) => (
        <div key={path} style={{ display: pathname === path ? 'block' : 'none' }}>
          {path === '/' ? <Component partner={partner} /> : <Component />}
        </div>
      ))}
    </>
  );
}
