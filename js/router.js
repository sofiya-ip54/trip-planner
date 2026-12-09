// Hash-роутинг: обрала його, бо він працює без налаштування сервера і з F5 на будь-якій «сторінці».
// Таблиця маршрутів: патерн -> назва сторінки (саму сторінку малює main#app в index.html)
const routes = [
    { path: '/', view: 'home' },
    { path: '/trip/:id', view: 'trip' },
    { path: '/trip/:id/stop/:stopId', view: 'stop' }
];

function getPath() {
    return location.hash.slice(1) || '/';
}

// порівнює шлях з патернами по сегментах і дістає параметри (:id, :stopId)
function matchRoute(path) {
    const pathParts = path.split('/').filter(Boolean);

    for (const route of routes) {
        const routeParts = route.path.split('/').filter(Boolean);
        if (routeParts.length !== pathParts.length) {
            continue;
        }

        const params = {};
        const isMatch = routeParts.every((part, i) => {
            if (part.startsWith(':')) {
                params[part.slice(1)] = pathParts[i];
                return true;
            }
            return part === pathParts[i];
        });

        if (isMatch) {
            return { view: route.view, params };
        }
    }

    return null;
}

function navigate(path) {
    location.hash = path;
}

// onChange отримує результат matchRoute (або null, якщо маршруту немає)
function startRouter(onChange) {
    const render = () => {
        onChange(matchRoute(getPath()));
        window.scrollTo(0, 0);
    };

    window.addEventListener('hashchange', render);

    // посилання з data-link ведуть через navigate() замість звичайного переходу
    document.addEventListener('click', event => {
        const link = event.target.closest('a[data-link]');
        if (!link) {
            return;
        }
        event.preventDefault();
        navigate(link.getAttribute('href').slice(1));
    });

    render();
}