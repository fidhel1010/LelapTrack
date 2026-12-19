import { GlobalRegistrator } from '@happy-dom/global-registrator';

GlobalRegistrator.register({ url: 'http://localhost:3000/' });

// Tests never talk to a real server, even when a local .env enables cloud sync.
delete process.env.VITE_API_URL;
