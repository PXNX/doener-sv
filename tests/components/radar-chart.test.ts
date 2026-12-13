// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/svelte';
import RadarChart from '../../src/lib/components/RadarChart.svelte';

const axes = [
	{ label: 'Meat', emoji: '🥩', value: 4 },
	{ label: 'Bread', emoji: '🍞', value: 5 },
	{ label: 'Veggies', emoji: '🥬', value: 3 },
	{ label: 'Sauce', emoji: '🫗', value: 4 },
];

describe('RadarChart', () => {
	it('renders a polygon for valid axes', () => {
		const { container } = render(RadarChart, { props: { axes } });
		const polygons = container.querySelectorAll('polygon');
		expect(polygons.length).toBeGreaterThan(0);
		expect(container.querySelector('svg')).toBeInTheDocument();
	});

	it('prints the axis labels and values', () => {
		const { container } = render(RadarChart, {
			props: { axes: [{ label: 'Meat', emoji: '🥩', value: 4 }] },
		});
		expect(container.textContent).toContain('Not enough ratings');
	});

	it('shows labels for enough axes', () => {
		const { container } = render(RadarChart, { props: { axes } });
		const text = container.textContent ?? '';
		expect(text).toContain('Meat');
		expect(text).toContain('Bread');
		expect(text).toContain('4.0');
	});

	it('hides the chart when fewer than three axes have values', () => {
		const { container } = render(RadarChart, {
			props: {
				axes: [
					{ label: 'Meat', emoji: '🥩', value: 4 },
					{ label: 'Bread', emoji: '🍞', value: null },
				],
			},
		});
		expect(container.querySelector('svg')).toBeNull();
	});
});
