import { describe, it, expect } from 'vitest';
import {
	extractSessionVariableNames,
	findSessionVariableReferencesInNode,
	findAllSessionVariableReferences,
	getSessionVariableReferenceCount,
	getSessionVariableUsageDetails,
	canDeleteSessionVariable,
	updateSessionVariableReferences,
	replaceSessionVariableNameInText,
	validateSessionVariableReferences
} from './propertyReferences';
import type { Node, SessionVariable } from './types';

// Test data
const mockSessionVariables: SessionVariable[] = [
	{
		id: 'sv1',
		name: 'userAge',
		type: 'Integer',
		scope: 'Local',
		value: '25',
		createdAt: new Date(),
		updatedAt: new Date()
	},
	{
		id: 'sv2',
		name: 'userName',
		type: 'String',
		scope: 'Global',
		value: 'John',
		createdAt: new Date(),
		updatedAt: new Date()
	},
	{
		id: 'sv3',
		name: 'preferences',
		type: 'Object',
		scope: 'Global',
		value: '{"theme": "dark"}',
		createdAt: new Date(),
		updatedAt: new Date()
	}
];

const mockNode: Node = {
	id: 'node1',
	name: 'Test Node',
	type: 'ask',
	x: 0,
	y: 0,
	selected: false,
	transitions: [
		{
			id: 'trans1',
			label: 'Go to next if ${session.userAge} > 18',
			targetNodeId: 'node2'
		}
	],
	managementInfo: [
		{
			id: 'mgmt1',
			condition: '{session.userName} is not empty',
			event: 'USER_CHECK',
			eventData: '[session.preferences]'
		}
	],
	prompts: [
		{
			id: 'prompt1',
			promptGroup: 'Audio-Initial',
			condition: 'session.userAge >= 21',
			prompt: 'Welcome ${session.userName}!'
		}
	],
	propertyOverrides: []
};

describe('Session Variable Reference Tracking', () => {
	describe('extractSessionVariableNames', () => {
		it('should extract session variable names from ${session.name} pattern', () => {
			const text = 'Hello ${session.userName}, you are ${session.userAge} years old';
			const names = extractSessionVariableNames(text);
			expect(names).toEqual(['userName', 'userAge']);
		});

		it('should extract session variable names from {session.name} pattern', () => {
			const text = 'Check if {session.userName} exists';
			const names = extractSessionVariableNames(text);
			expect(names).toEqual(['userName']);
		});

		it('should extract session variable names from [session.name] pattern', () => {
			const text = 'Data: [session.preferences]';
			const names = extractSessionVariableNames(text);
			expect(names).toEqual(['preferences']);
		});

		it('should extract session variable names from session.name pattern', () => {
			const text = 'if session.userAge > 18 then proceed';
			const names = extractSessionVariableNames(text);
			expect(names).toEqual(['userAge']);
		});

		it('should handle multiple patterns in same text', () => {
			const text = '${session.userName} and {session.userAge} and [session.preferences] and session.userName';
			const names = extractSessionVariableNames(text);
			expect(names).toEqual(['userName', 'userAge', 'preferences']);
		});

		it('should return empty array for text without session variables', () => {
			const text = 'No session variables here';
			const names = extractSessionVariableNames(text);
			expect(names).toEqual([]);
		});

		it('should return empty array for empty or null text', () => {
			expect(extractSessionVariableNames('')).toEqual([]);
			expect(extractSessionVariableNames(null as any)).toEqual([]);
			expect(extractSessionVariableNames(undefined as any)).toEqual([]);
		});

		it('should handle invalid session variable names', () => {
			const text = '${session.123invalid} and {session.} and [session.valid_name]';
			const names = extractSessionVariableNames(text);
			expect(names).toEqual(['valid_name']);
		});
	});

	describe('findSessionVariableReferencesInNode', () => {
		it('should find session variable references in management info', () => {
			const references = findSessionVariableReferencesInNode(mockNode, mockSessionVariables);
			
			const conditionRef = references.find(r => r.field === 'condition');
			expect(conditionRef).toBeDefined();
			expect(conditionRef?.value).toBe('{session.userName} is not empty');
			expect(conditionRef?.location).toBe('condition');

			const eventDataRef = references.find(r => r.field === 'eventData');
			expect(eventDataRef).toBeDefined();
			expect(eventDataRef?.value).toBe('[session.preferences]');
			expect(eventDataRef?.location).toBe('eventData');
		});

		it('should find session variable references in prompts', () => {
			const references = findSessionVariableReferencesInNode(mockNode, mockSessionVariables);
			
			const promptConditionRef = references.find(r => r.field === 'prompt.condition');
			expect(promptConditionRef).toBeDefined();
			expect(promptConditionRef?.value).toBe('session.userAge >= 21');

			const promptRef = references.find(r => r.field === 'prompt.prompt');
			expect(promptRef).toBeDefined();
			expect(promptRef?.value).toBe('Welcome ${session.userName}!');
		});

		it('should find session variable references in transitions', () => {
			const references = findSessionVariableReferencesInNode(mockNode, mockSessionVariables);
			
			const transitionRef = references.find(r => r.field === 'transition.label');
			expect(transitionRef).toBeDefined();
			expect(transitionRef?.value).toBe('Go to next if ${session.userAge} > 18');
			expect(transitionRef?.location).toBe('transition');
		});

		it('should include node information in references', () => {
			const references = findSessionVariableReferencesInNode(mockNode, mockSessionVariables);
			
			references.forEach(ref => {
				expect(ref.nodeId).toBe('node1');
				expect(ref.nodeName).toBe('Test Node');
			});
		});

		it('should return empty array for node without session variable references', () => {
			const nodeWithoutRefs: Node = {
				id: 'node2',
				type: 'play',
				x: 0,
				y: 0,
				selected: false,
				transitions: [],
				managementInfo: [],
				prompts: [],
				propertyOverrides: []
			};

			const references = findSessionVariableReferencesInNode(nodeWithoutRefs, mockSessionVariables);
			expect(references).toEqual([]);
		});
	});

	describe('findAllSessionVariableReferences', () => {
		it('should find all session variable references across multiple nodes', () => {
			const nodes = [mockNode];
			const usage = findAllSessionVariableReferences(nodes, mockSessionVariables);

			expect(usage).toHaveLength(3);

			const userNameUsage = usage.find(u => u.sessionVariableName === 'userName');
			expect(userNameUsage?.totalCount).toBe(2); // condition and prompt

			const userAgeUsage = usage.find(u => u.sessionVariableName === 'userAge');
			expect(userAgeUsage?.totalCount).toBe(2); // transition and prompt condition

			const preferencesUsage = usage.find(u => u.sessionVariableName === 'preferences');
			expect(preferencesUsage?.totalCount).toBe(1); // eventData
		});

		it('should initialize usage for session variables with no references', () => {
			const unusedSessionVar: SessionVariable = {
				id: 'sv4',
				name: 'unusedVar',
				type: 'String',
				scope: 'Local',
				value: '',
				createdAt: new Date(),
				updatedAt: new Date()
			};

			const usage = findAllSessionVariableReferences([mockNode], [...mockSessionVariables, unusedSessionVar]);
			const unusedUsage = usage.find(u => u.sessionVariableName === 'unusedVar');
			
			expect(unusedUsage).toBeDefined();
			expect(unusedUsage?.totalCount).toBe(0);
			expect(unusedUsage?.references).toEqual([]);
		});
	});

	describe('getSessionVariableReferenceCount', () => {
		it('should return correct reference count for session variable', () => {
			const count = getSessionVariableReferenceCount('sv1', [mockNode], mockSessionVariables);
			expect(count).toBe(2); // userAge is referenced in transition and prompt condition
		});

		it('should return 0 for session variable with no references', () => {
			const unusedSessionVar: SessionVariable = {
				id: 'sv4',
				name: 'unusedVar',
				type: 'String',
				scope: 'Local',
				value: '',
				createdAt: new Date(),
				updatedAt: new Date()
			};

			const count = getSessionVariableReferenceCount('sv4', [mockNode], [...mockSessionVariables, unusedSessionVar]);
			expect(count).toBe(0);
		});
	});

	describe('getSessionVariableUsageDetails', () => {
		it('should return detailed usage information', () => {
			const details = getSessionVariableUsageDetails('sv2', [mockNode], mockSessionVariables);
			
			expect(details).toBeDefined();
			expect(details?.sessionVariableName).toBe('userName');
			expect(details?.totalCount).toBe(2);
			expect(details?.references).toHaveLength(2);
		});

		it('should return null for non-existent session variable', () => {
			const details = getSessionVariableUsageDetails('nonexistent', [mockNode], mockSessionVariables);
			expect(details).toBeNull();
		});
	});

	describe('canDeleteSessionVariable', () => {
		it('should prevent deletion of referenced session variable', () => {
			const result = canDeleteSessionVariable('sv1', [mockNode], mockSessionVariables);
			
			expect(result.canDelete).toBe(false);
			expect(result.reason).toBe('Session variable is referenced in 2 location(s)');
			expect(result.referenceCount).toBe(2);
		});

		it('should allow deletion of unreferenced session variable', () => {
			const unusedSessionVar: SessionVariable = {
				id: 'sv4',
				name: 'unusedVar',
				type: 'String',
				scope: 'Local',
				value: '',
				createdAt: new Date(),
				updatedAt: new Date()
			};

			const result = canDeleteSessionVariable('sv4', [mockNode], [...mockSessionVariables, unusedSessionVar]);
			
			expect(result.canDelete).toBe(true);
			expect(result.referenceCount).toBe(0);
		});
	});

	describe('replaceSessionVariableNameInText', () => {
		it('should replace ${session.name} pattern', () => {
			const text = 'Hello ${session.oldName}!';
			const result = replaceSessionVariableNameInText(text, 'oldName', 'newName');
			expect(result).toBe('Hello ${session.newName}!');
		});

		it('should replace {session.name} pattern', () => {
			const text = 'Check {session.oldName}';
			const result = replaceSessionVariableNameInText(text, 'oldName', 'newName');
			expect(result).toBe('Check {session.newName}');
		});

		it('should replace [session.name] pattern', () => {
			const text = 'Data: [session.oldName]';
			const result = replaceSessionVariableNameInText(text, 'oldName', 'newName');
			expect(result).toBe('Data: [session.newName]');
		});

		it('should replace session.name pattern', () => {
			const text = 'if session.oldName > 0';
			const result = replaceSessionVariableNameInText(text, 'oldName', 'newName');
			expect(result).toBe('if session.newName > 0');
		});

		it('should replace multiple occurrences', () => {
			const text = '${session.oldName} and {session.oldName} and session.oldName';
			const result = replaceSessionVariableNameInText(text, 'oldName', 'newName');
			expect(result).toBe('${session.newName} and {session.newName} and session.newName');
		});

		it('should not replace partial matches', () => {
			const text = '${session.oldNameSuffix} and session.prefixOldName';
			const result = replaceSessionVariableNameInText(text, 'oldName', 'newName');
			expect(result).toBe('${session.oldNameSuffix} and session.prefixOldName');
		});

		it('should handle empty or null text', () => {
			expect(replaceSessionVariableNameInText('', 'old', 'new')).toBe('');
			expect(replaceSessionVariableNameInText(null as any, 'old', 'new')).toBe(null);
			expect(replaceSessionVariableNameInText(undefined as any, 'old', 'new')).toBe(undefined);
		});
	});

	describe('updateSessionVariableReferences', () => {
		it('should update session variable references in all node fields', () => {
			const updatedNodes = updateSessionVariableReferences([mockNode], 'userName', 'newUserName');
			const updatedNode = updatedNodes[0];

			// Check management info
			expect(updatedNode.managementInfo[0].condition).toBe('{session.newUserName} is not empty');

			// Check prompts
			expect(updatedNode.prompts[0].prompt).toBe('Welcome ${session.newUserName}!');

			// Check that other session variables are not affected
			expect(updatedNode.transitions[0].label).toBe('Go to next if ${session.userAge} > 18');
		});

		it('should not modify original nodes', () => {
			const originalCondition = mockNode.managementInfo[0].condition;
			updateSessionVariableReferences([mockNode], 'userName', 'newUserName');
			
			// Original node should be unchanged
			expect(mockNode.managementInfo[0].condition).toBe(originalCondition);
		});
	});

	describe('validateSessionVariableReferences', () => {
		it('should validate that all session variable references exist', () => {
			const result = validateSessionVariableReferences([mockNode], mockSessionVariables);
			
			expect(result.isValid).toBe(true);
			expect(result.errors).toEqual([]);
		});

		it('should detect undefined session variable references', () => {
			const nodeWithInvalidRef: Node = {
				...mockNode,
				managementInfo: [
					{
						id: 'mgmt1',
						condition: '{session.undefinedVar} is not empty',
						event: 'TEST',
						eventData: ''
					}
				]
			};

			const result = validateSessionVariableReferences([nodeWithInvalidRef], mockSessionVariables);
			
			expect(result.isValid).toBe(false);
			expect(result.errors).toHaveLength(1);
			expect(result.errors[0]).toContain('references undefined session variable "undefinedVar"');
		});

		it('should include node information in error messages', () => {
			const nodeWithInvalidRef: Node = {
				...mockNode,
				name: 'Problem Node',
				prompts: [
					{
						id: 'prompt1',
						promptGroup: 'Audio-Initial',
						condition: '',
						prompt: 'Hello ${session.missingVar}!'
					}
				]
			};

			const result = validateSessionVariableReferences([nodeWithInvalidRef], mockSessionVariables);
			
			expect(result.errors[0]).toContain('Node "Problem Node"');
			expect(result.errors[0]).toContain('prompt.prompt');
		});
	});
});