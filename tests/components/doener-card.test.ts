// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/svelte';
import DoenerCard from '../../src/lib/components/DoenerCard.svelte';
import type { DoenerRestaurantResult } from '../../src/lib/types';

function restaurant(overrides: Partial<DoenerRestaurantResult> = {}): DoenerRestaurantResult {
	return {
		id: 1,
		name: 'Mustafa Gemüse Döner',
		doenerImage: null,
		city: 'Berlin',
		country: 'DE',
		latitude: 52.5,
		longitude: 13.4,
		reviewCount: 3,
		averageRating: 4.6,
		avgPrice: 8.25,
		minPrice: 7,
		maxPrice: 9,
		topProteins: [{ label: 'Chicken', pct: 67 }],
		topStyles: [{ label: 'layered', pct: 67 }],
		topSauces: [{ label: 'Garlic', pct: 67 }],
		topVeggies: [],
		mostCommonBreadSesame: true,
		mostCommonBreadFluffy: true,
		mostCommonBreadCrispy: false,
		mostCommonMeatType: 'layered',
		mostCommonMeatProtein: 'Chicken',
		mostCommonMeatSeasoning: null,
		mostCommonYoghurtSauce: true,
		mostCommonGarlicSauce: true,
		mostCommonHerbalSauce: false,
		mostCommonCocktailSauce: false,
		mostCommonSpicySauce: false,
		latestReviewImage: null,
		latestReviewNotes: null,
		...overrides,
	};
}

describe('DoenerCard', () => {
	it('links to the detail page and names the link', () => {
		const { getByRole } = render(DoenerCard, { props: { restaurant: restaurant() } });
		const link = getByRole('link');
		expect(link).toHaveAttribute('href', '/doener/1');
		expect(link).toHaveAccessibleName(/Mustafa Gemüse Döner/);
	});

	it('shows the name, city and country', () => {
		const { getByText } = render(DoenerCard, { props: { restaurant: restaurant() } });
		expect(getByText('Mustafa Gemüse Döner')).toBeInTheDocument();
		expect(getByText('Berlin, DE')).toBeInTheDocument();
	});

	it('shows the rating and position when reviewed', () => {
		const { getByText } = render(DoenerCard, {
			props: { restaurant: restaurant(), position: 2, rankingLabel: 'Meat rating' },
		});
		expect(getByText('#2')).toBeInTheDocument();
		expect(getByText('4.6')).toBeInTheDocument();
		expect(getByText('Meat rating')).toBeInTheDocument();
	});

	it('hides the rating for unreviewed spots', () => {
		const { queryByText } = render(DoenerCard, {
			props: { restaurant: restaurant({ reviewCount: 0, averageRating: null }) },
		});
		expect(queryByText('0.0')).not.toBeInTheDocument();
	});

	it('shows the distance when provided', () => {
		const { getByText } = render(DoenerCard, {
			props: { restaurant: restaurant({ distance: 2.34 }) },
		});
		expect(getByText('2.3 km')).toBeInTheDocument();
	});

	it('renders translated protein, sauce and price chips', () => {
		const { getByText } = render(DoenerCard, { props: { restaurant: restaurant() } });
		expect(getByText(/Chicken/)).toBeInTheDocument();
		expect(getByText(/Garlic/)).toBeInTheDocument();
		expect(getByText('€8.3')).toBeInTheDocument();
	});

	it('falls back to a placeholder image', () => {
		const { container } = render(DoenerCard, { props: { restaurant: restaurant() } });
		expect(container.querySelector('img')).toBeNull();
	});
});
