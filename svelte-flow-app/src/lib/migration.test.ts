import { describe, it, expect } from 'vitest';
import { migrateStatePropertiesToFlow, needsMigration, validateMigratedData } from './migration';
import type { Node, PropertyRow, PropertyValueRow } from './types';

describe('Migration Utility', () => {
  describe('migrateStatePropertiesToFlow', () => {
    it('should migrate simple properties correctly', () => {
      const nodes: Node[] = [
        {
          id: 'node1',
          type: 'ask',
          x: 0,
          y: 0,
          selected: false,
          transitions: [],
          managementInfo: [],
          prompts: [],
          propertyOverrides: [],
          properties: [
            { id: 'prop1', name: 'userName', type: 'String' },
            { id: 'prop2', name: 'age', type: 'Integer' }
          ] as PropertyRow[],
          propertyValues: [
            { id: 'val1', propertyName: 'userName', value: 'John' },
            { id: 'val2', propertyName: 'age', value: '25' }
          ] as PropertyValueRow[]
        }
      ];

      const result = migrateStatePropertiesToFlow(nodes);

      expect(result.flowProperties).toHaveLength(2);
      expect(result.flowProperties[0].name).toBe('userName');
      expect(result.flowProperties[0].type).toBe('String');
      expect(result.flowProperties[0].defaultValue).toBe('');
      expect(result.flowProperties[1].name).toBe('age');
      expect(result.flowProperties[1].type).toBe('Integer');
      expect(result.flowProperties[1].defaultValue).toBe('0');

      expect(result.updatedNodes).toHaveLength(1);
      expect(result.updatedNodes[0].propertyOverrides).toHaveLength(2);
      expect(result.updatedNodes[0].properties).toBeUndefined();
      expect(result.updatedNodes[0].propertyValues).toBeUndefined();
    });

    it('should deduplicate properties across multiple nodes', () => {
      const nodes: Node[] = [
        {
          id: 'node1',
          type: 'ask',
          x: 0,
          y: 0,
          selected: false,
          transitions: [],
          managementInfo: [],
          prompts: [],
          propertyOverrides: [],
          properties: [
            { id: 'prop1', name: 'userName', type: 'String' }
          ] as PropertyRow[],
          propertyValues: [
            { id: 'val1', propertyName: 'userName', value: 'John' }
          ] as PropertyValueRow[]
        },
        {
          id: 'node2',
          type: 'play',
          x: 100,
          y: 100,
          selected: false,
          transitions: [],
          managementInfo: [],
          prompts: [],
          propertyOverrides: [],
          properties: [
            { id: 'prop2', name: 'userName', type: 'String' }
          ] as PropertyRow[],
          propertyValues: [
            { id: 'val2', propertyName: 'userName', value: 'Jane' }
          ] as PropertyValueRow[]
        }
      ];

      const result = migrateStatePropertiesToFlow(nodes);

      expect(result.flowProperties).toHaveLength(1);
      expect(result.flowProperties[0].name).toBe('userName');
      expect(result.updatedNodes[0].propertyOverrides).toHaveLength(1);
      expect(result.updatedNodes[1].propertyOverrides).toHaveLength(1);
    });

    it('should not create overrides for default values', () => {
      const nodes: Node[] = [
        {
          id: 'node1',
          type: 'ask',
          x: 0,
          y: 0,
          selected: false,
          transitions: [],
          managementInfo: [],
          prompts: [],
          propertyOverrides: [],
          properties: [
            { id: 'prop1', name: 'isActive', type: 'Boolean' }
          ] as PropertyRow[],
          propertyValues: [
            { id: 'val1', propertyName: 'isActive', value: 'false' } // Default value
          ] as PropertyValueRow[]
        }
      ];

      const result = migrateStatePropertiesToFlow(nodes);

      expect(result.flowProperties).toHaveLength(1);
      expect(result.updatedNodes[0].propertyOverrides).toHaveLength(0); // No override created
    });

    it('should handle type conflicts by using first encountered type', () => {
      const nodes: Node[] = [
        {
          id: 'node1',
          type: 'ask',
          x: 0,
          y: 0,
          selected: false,
          transitions: [],
          managementInfo: [],
          prompts: [],
          propertyOverrides: [],
          properties: [
            { id: 'prop1', name: 'value', type: 'String' }
          ] as PropertyRow[]
        },
        {
          id: 'node2',
          type: 'play',
          x: 100,
          y: 100,
          selected: false,
          transitions: [],
          managementInfo: [],
          prompts: [],
          propertyOverrides: [],
          properties: [
            { id: 'prop2', name: 'value', type: 'Integer' }
          ] as PropertyRow[]
        }
      ];

      const result = migrateStatePropertiesToFlow(nodes);

      expect(result.flowProperties).toHaveLength(1);
      expect(result.flowProperties[0].type).toBe('String'); // First encountered type
      expect(result.migrationReport.validationErrors).toContain(
        'Property "value" has conflicting types: String vs Integer. Using String.'
      );
    });

    it('should validate property values and skip invalid ones', () => {
      const nodes: Node[] = [
        {
          id: 'node1',
          type: 'ask',
          x: 0,
          y: 0,
          selected: false,
          transitions: [],
          managementInfo: [],
          prompts: [],
          propertyOverrides: [],
          properties: [
            { id: 'prop1', name: 'age', type: 'Integer' }
          ] as PropertyRow[],
          propertyValues: [
            { id: 'val1', propertyName: 'age', value: 'not-a-number' }
          ] as PropertyValueRow[]
        }
      ];

      const result = migrateStatePropertiesToFlow(nodes);

      expect(result.updatedNodes[0].propertyOverrides).toHaveLength(0); // Invalid value skipped
      expect(result.migrationReport.validationErrors).toContain(
        'Node 1: Invalid value "not-a-number" for Integer property "age". Using default value.'
      );
    });

    it('should handle empty or missing property names', () => {
      const nodes: Node[] = [
        {
          id: 'node1',
          type: 'ask',
          x: 0,
          y: 0,
          selected: false,
          transitions: [],
          managementInfo: [],
          prompts: [],
          propertyOverrides: [],
          properties: [
            { id: 'prop1', name: '', type: 'String' },
            { id: 'prop2', name: '  ', type: 'String' }
          ] as PropertyRow[]
        }
      ];

      const result = migrateStatePropertiesToFlow(nodes);

      expect(result.flowProperties).toHaveLength(0);
      expect(result.migrationReport.validationErrors).toContain(
        'Node 1: Property with empty name found and skipped'
      );
    });

    it('should handle property values without corresponding properties', () => {
      const nodes: Node[] = [
        {
          id: 'node1',
          type: 'ask',
          x: 0,
          y: 0,
          selected: false,
          transitions: [],
          managementInfo: [],
          prompts: [],
          propertyOverrides: [],
          properties: [] as PropertyRow[],
          propertyValues: [
            { id: 'val1', propertyName: 'nonExistent', value: 'value' }
          ] as PropertyValueRow[]
        }
      ];

      const result = migrateStatePropertiesToFlow(nodes);

      expect(result.updatedNodes[0].propertyOverrides).toHaveLength(0);
      expect(result.migrationReport.validationErrors).toContain(
        'Node 1: Property value for "nonExistent" found but no corresponding property definition. Skipped.'
      );
    });

    it('should generate migration report correctly', () => {
      const nodes: Node[] = [
        {
          id: 'node1',
          type: 'ask',
          x: 0,
          y: 0,
          selected: false,
          transitions: [],
          managementInfo: [],
          prompts: [],
          propertyOverrides: [],
          properties: [
            { id: 'prop1', name: 'userName', type: 'String' },
            { id: 'prop2', name: 'age', type: 'Integer' }
          ] as PropertyRow[],
          propertyValues: [
            { id: 'val1', propertyName: 'userName', value: 'John' },
            { id: 'val2', propertyName: 'age', value: '0' } // Default value, no override
          ] as PropertyValueRow[]
        }
      ];

      const result = migrateStatePropertiesToFlow(nodes);

      expect(result.migrationReport.propertiesFound).toBe(2);
      expect(result.migrationReport.propertiesMigrated).toBe(2);
      expect(result.migrationReport.overridesCreated).toBe(1); // Only userName override
      expect(result.migrationReport.validationErrors).toHaveLength(0);
    });
  });

  describe('needsMigration', () => {
    it('should return true when nodes have legacy properties', () => {
      const nodes: Node[] = [
        {
          id: 'node1',
          type: 'ask',
          x: 0,
          y: 0,
          selected: false,
          transitions: [],
          managementInfo: [],
          prompts: [],
          propertyOverrides: [],
          properties: [{ id: 'prop1', name: 'test', type: 'String' }] as PropertyRow[]
        }
      ];

      expect(needsMigration(nodes)).toBe(true);
    });

    it('should return true when nodes have legacy property values', () => {
      const nodes: Node[] = [
        {
          id: 'node1',
          type: 'ask',
          x: 0,
          y: 0,
          selected: false,
          transitions: [],
          managementInfo: [],
          prompts: [],
          propertyOverrides: [],
          propertyValues: [{ id: 'val1', propertyName: 'test', value: 'value' }] as PropertyValueRow[]
        }
      ];

      expect(needsMigration(nodes)).toBe(true);
    });

    it('should return false when nodes have no legacy properties', () => {
      const nodes: Node[] = [
        {
          id: 'node1',
          type: 'ask',
          x: 0,
          y: 0,
          selected: false,
          transitions: [],
          managementInfo: [],
          prompts: [],
          propertyOverrides: []
        }
      ];

      expect(needsMigration(nodes)).toBe(false);
    });
  });

  describe('validateMigratedData', () => {
    it('should validate correct migrated data', () => {
      const flowProperties = [
        {
          id: 'prop1',
          name: 'userName',
          type: 'String' as const,
          defaultValue: '',
          description: 'User name'
        }
      ];

      const nodes: Node[] = [
        {
          id: 'node1',
          type: 'ask',
          x: 0,
          y: 0,
          selected: false,
          transitions: [],
          managementInfo: [],
          prompts: [],
          propertyOverrides: [
            {
              id: 'override1',
              propertyId: 'prop1',
              value: 'John',
              isOverridden: true
            }
          ]
        }
      ];

      const result = validateMigratedData(flowProperties, nodes);

      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should detect duplicate property names', () => {
      const flowProperties = [
        {
          id: 'prop1',
          name: 'userName',
          type: 'String' as const,
          defaultValue: ''
        },
        {
          id: 'prop2',
          name: 'userName',
          type: 'String' as const,
          defaultValue: ''
        }
      ];

      const result = validateMigratedData(flowProperties, []);

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Duplicate property name: "userName"');
    });

    it('should detect invalid property references in overrides', () => {
      const flowProperties = [
        {
          id: 'prop1',
          name: 'userName',
          type: 'String' as const,
          defaultValue: ''
        }
      ];

      const nodes: Node[] = [
        {
          id: 'node1',
          type: 'ask',
          x: 0,
          y: 0,
          selected: false,
          transitions: [],
          managementInfo: [],
          prompts: [],
          propertyOverrides: [
            {
              id: 'override1',
              propertyId: 'nonexistent',
              value: 'John',
              isOverridden: true
            }
          ]
        }
      ];

      const result = validateMigratedData(flowProperties, nodes);

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain(
        'Node 1, override 1: References non-existent property ID "nonexistent"'
      );
    });

    it('should detect legacy properties that were not removed', () => {
      const nodes: Node[] = [
        {
          id: 'node1',
          type: 'ask',
          x: 0,
          y: 0,
          selected: false,
          transitions: [],
          managementInfo: [],
          prompts: [],
          propertyOverrides: [],
          properties: [{ id: 'prop1', name: 'test', type: 'String' }] as PropertyRow[]
        }
      ];

      const result = validateMigratedData([], nodes);

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Node 1: Still contains legacy properties array');
    });
  });
});