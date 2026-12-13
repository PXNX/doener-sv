import { defineEnvVars } from '@sveltejs/kit/env';

/** Optional string: returns undefined when the variable is not set. */
const optionalString = (value: string | undefined) => value;

/**
 * Environment contract for the app. Variables listed here are available from
 * `$app/env/private` (server only) or `$app/env/public` (browser).
 */
export const variables = defineEnvVars({
	DATABASE_URL: {
		schema: optionalString,
		description: 'Postgres connection string. Omit it to run in mock mode.',
	},
	MOCK_DB: {
		schema: optionalString,
		description: 'Set to 1 to use the in-memory PGlite database with seed data.',
	},
	MOCK_STORAGE: {
		schema: optionalString,
		description: 'Set to 1 to use placeholder images instead of Backblaze B2.',
	},
	MN_DEV_AUTH: {
		schema: optionalString,
		description: 'Development only: fake a signed-in viewer, e.g. admin or user.',
	},
	BACKBLAZE_KEY_ID: { schema: optionalString },
	BACKBLAZE_APPLICATION_KEY: { schema: optionalString },
	BACKBLAZE_BUCKET_NAME: { schema: optionalString },
	BACKBLAZE_REGION: { schema: optionalString },
	BACKBLAZE_ENDPOINT: { schema: optionalString },
	GOOGLE_CLIENT_ID: { schema: optionalString },
	GOOGLE_CLIENT_SECRET: { schema: optionalString },
	GOOGLE_REDIRECT_URI: { schema: optionalString },
});
