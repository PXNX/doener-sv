// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { render, within } from '@testing-library/svelte';
import AdminOverview from '../../src/routes/admin/+page.svelte';
import type { AdminTelemetry } from '../../src/lib/server/admin-telemetry';

function telemetry(overrides: Partial<AdminTelemetry> = {}): AdminTelemetry {
	return {
		users: { total: 3, last7: 1, last30: 2 },
		spots: { total: 6, last7: 2, last30: 4, withoutReviews: 1 },
		reviews: {
			total: 10,
			last7: 3,
			last30: 5,
			withPhoto: 4,
			photoShare: 40,
			averageRating: 4.25,
			averageMeat: 4.1,
			averageBread: 4.2,
			averageVeggies: 3.9,
			averageSauce: 4.4,
			averagePrice: 7.5,
		},
		favorites: 2,
		photos: 8,
		activity: Array.from({ length: 14 }, (_, index) => ({
			date: `2026-12-${String(index + 6).padStart(2, '0')}`,
			reviews: index,
			spots: index % 3,
		})),
		distribution: [
			{ bucket: 4, count: 6 },
			{ bucket: 5, count: 4 },
		],
		cities: [{ city: 'Berlin', country: 'DE', spots: 3, reviews: 7 }],
		contributors: [{ id: 'u1', name: 'Ayşe Yılmaz', reviews: 5 }],
		recentUsers: [{ id: 'u2', name: 'New User', createdAt: '2026-12-18T10:00:00.000Z' }],
		...overrides,
	};
}

function renderOverview(data: AdminTelemetry) {
	return render(AdminOverview, { props: { data: { telemetry: data } as never } });
}

describe('AdminOverview', () => {
	it('shows the headline numbers with growth hints', () => {
		const { getByText } = renderOverview(telemetry());

		expect(getByText('Users')).toBeInTheDocument();
		expect(getByText('+1 this week · +2 this month')).toBeInTheDocument();
		expect(getByText('Favorites')).toBeInTheDocument();
		expect(getByText('40% of reviews have one')).toBeInTheDocument();
	});

	it('shows the average rating, price and rating distribution', () => {
		const { getByText, getAllByText } = renderOverview(telemetry());

		expect(getByText('4.25')).toBeInTheDocument();
		expect(getByText('€7.50')).toBeInTheDocument();
		// 5 stars and 4 stars each have a row; 1-3 are zero-filled.
		expect(getAllByText('0').length).toBeGreaterThanOrEqual(3);
	});

	it('lists cities, contributors, recent users and gaps', () => {
		const { getByText } = renderOverview(telemetry());

		expect(getByText('Berlin')).toBeInTheDocument();
		expect(getByText('Ayşe Yılmaz')).toBeInTheDocument();
		expect(getByText('New User')).toBeInTheDocument();

		// Each gap row carries its own number: scope the lookup to the row.
		const withoutPhoto = getByText('Reviews without a photo').closest('li');
		expect(withoutPhoto).not.toBeNull();
		expect(within(withoutPhoto as HTMLElement).getByText('6')).toBeInTheDocument();
	});

	it('renders empty states instead of empty lists', () => {
		const { getByText } = renderOverview(
			telemetry({
				cities: [],
				contributors: [],
				recentUsers: [],
				distribution: [],
				activity: [],
			}),
		);

		expect(getByText('No spots yet.')).toBeInTheDocument();
		expect(getByText('No contributors yet.')).toBeInTheDocument();
		expect(getByText('No users yet.')).toBeInTheDocument();
	});
});
