import { GlobalRegistrator } from '@happy-dom/global-registrator';

GlobalRegistrator.register({ url: 'http://localhost:3000/' });

// Tests never talk to a real server, even when a local .env enables cloud sync.
delete process.env.VITE_API_URL;

// Pages are loaded lazily; on a busy machine the first load can take longer than the
// default 1 s that findBy*/waitFor wait, which made tests fail at random.
const { configure } = await import('@testing-library/react');
configure({ asyncUtilTimeout: 5000 });
