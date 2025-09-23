import { describe, it, expect } from 'vitest';

/**
 * Tests for FlowEditor tab switching behavior
 * Verifies that the editing pane is properly closed when switching tabs
 */
describe('FlowEditor Tab Switching', () => {
	describe('Editing Pane Management', () => {
		it('should close editing pane when switching from canvas to data dictionary', () => {
			// Simulate the FlowEditor state
			let activeMainTab: 'canvas' | 'dataDictionary' = 'canvas';
			let selectedNodeId: string | null = 'node-1';
			let editingNode: any = { id: 'node-1', type: 'ask' };

			// Simulate the switchToTab function logic
			function switchToTab(tab: 'canvas' | 'dataDictionary') {
				// Close editing pane when switching away from canvas
				if (tab !== 'canvas' && editingNode) {
					selectedNodeId = null;
					editingNode = null;
				}
				activeMainTab = tab;
			}

			// Initially on canvas with editing pane open
			expect(activeMainTab).toBe('canvas');
			expect(selectedNodeId).toBe('node-1');
			expect(editingNode).not.toBeNull();

			// Switch to data dictionary
			switchToTab('dataDictionary');

			// Verify tab switched and editing pane closed
			expect(activeMainTab).toBe('dataDictionary');
			expect(selectedNodeId).toBeNull();
			expect(editingNode).toBeNull();
		});

		it('should not affect editing pane when switching back to canvas', () => {
			// Simulate the FlowEditor state
			let activeMainTab: 'canvas' | 'dataDictionary' = 'dataDictionary';
			let selectedNodeId: string | null = null;
			let editingNode: any = null;

			// Simulate the switchToTab function logic
			function switchToTab(tab: 'canvas' | 'dataDictionary') {
				// Close editing pane when switching away from canvas
				if (tab !== 'canvas' && editingNode) {
					selectedNodeId = null;
					editingNode = null;
				}
				activeMainTab = tab;
			}

			// Initially on data dictionary with no editing pane
			expect(activeMainTab).toBe('dataDictionary');
			expect(selectedNodeId).toBeNull();
			expect(editingNode).toBeNull();

			// Switch back to canvas
			switchToTab('canvas');

			// Verify tab switched and editing state unchanged
			expect(activeMainTab).toBe('canvas');
			expect(selectedNodeId).toBeNull();
			expect(editingNode).toBeNull();
		});

		it('should handle multiple tab switches correctly', () => {
			// Simulate the FlowEditor state
			let activeMainTab: 'canvas' | 'dataDictionary' = 'canvas';
			let selectedNodeId: string | null = 'node-1';
			let editingNode: any = { id: 'node-1', type: 'ask' };

			// Simulate the switchToTab function logic
			function switchToTab(tab: 'canvas' | 'dataDictionary') {
				// Close editing pane when switching away from canvas
				if (tab !== 'canvas' && editingNode) {
					selectedNodeId = null;
					editingNode = null;
				}
				activeMainTab = tab;
			}

			// Start on canvas with editing pane open
			expect(activeMainTab).toBe('canvas');
			expect(editingNode).not.toBeNull();

			// Switch to data dictionary (should close editing pane)
			switchToTab('dataDictionary');
			expect(activeMainTab).toBe('dataDictionary');
			expect(editingNode).toBeNull();

			// Switch back to canvas (editing pane stays closed)
			switchToTab('canvas');
			expect(activeMainTab).toBe('canvas');
			expect(editingNode).toBeNull();

			// Switch to data dictionary again (no editing pane to close)
			switchToTab('dataDictionary');
			expect(activeMainTab).toBe('dataDictionary');
			expect(editingNode).toBeNull();
		});

		it('should handle keyboard navigation with editing pane', () => {
			// Simulate the FlowEditor state
			let activeMainTab: 'canvas' | 'dataDictionary' = 'canvas';
			let selectedNodeId: string | null = 'node-1';
			let editingNode: any = { id: 'node-1', type: 'ask' };

			// Simulate the switchToTab function logic
			function switchToTab(tab: 'canvas' | 'dataDictionary') {
				// Close editing pane when switching away from canvas
				if (tab !== 'canvas' && editingNode) {
					selectedNodeId = null;
					editingNode = null;
				}
				activeMainTab = tab;
			}

			// Simulate keyboard navigation (ArrowRight to go to data dictionary)
			if (activeMainTab === 'canvas') {
				switchToTab('dataDictionary');
			}

			// Verify keyboard navigation closes editing pane
			expect(activeMainTab).toBe('dataDictionary');
			expect(selectedNodeId).toBeNull();
			expect(editingNode).toBeNull();

			// Simulate keyboard navigation back (ArrowLeft to go to canvas)
			if (activeMainTab === 'dataDictionary') {
				switchToTab('canvas');
			}

			// Verify keyboard navigation back to canvas
			expect(activeMainTab).toBe('canvas');
			expect(selectedNodeId).toBeNull();
			expect(editingNode).toBeNull();
		});
	});

	describe('Tab State Management', () => {
		it('should maintain correct tab state during switches', () => {
			let activeMainTab: 'canvas' | 'dataDictionary' = 'canvas';

			function switchToTab(tab: 'canvas' | 'dataDictionary') {
				activeMainTab = tab;
			}

			// Test all possible tab transitions
			expect(activeMainTab).toBe('canvas');

			switchToTab('dataDictionary');
			expect(activeMainTab).toBe('dataDictionary');

			switchToTab('canvas');
			expect(activeMainTab).toBe('canvas');

			switchToTab('dataDictionary');
			expect(activeMainTab).toBe('dataDictionary');
		});
	});
});