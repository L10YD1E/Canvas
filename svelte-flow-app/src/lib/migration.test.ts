import { describe, it, expect } from 'vitest';
import { 
  migrateStatePropertiesToFlow, 
  needsMigration, 
  validateMigratedData,
  migrateFlowDataForSessionVariables,
  needsSessionVariableMigration,
  migrateLegacySessionData,
  validateSessionVariableData,
  validateCompleteFlowData,
  migrateTransitionsToConditional,
  needsTransitionMigration,
  validateTransitionData,
  migrateConditionsToConditional,
  needsConditionMigration,
  validateConditionData
} from './migration';
import type { Node, PropertyRow, PropertyValueRow, FlowData, SessionVariable } from './types';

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

  describe('Session Variable Migration', () => {
    describe('migrateFlowDataForSessionVariables', () => {
      it('should add empty sessionVariables array when missing', () => {
        const flowData = {
          id: 'flow1',
          name: 'Test Flow',
          nodes: [],
          edges: [],
          flowProperties: []
        };

        const result = migrateFlowDataForSessionVariables(flowData);

        expect(result.sessionVariables).toEqual([]);
        expect(result.id).toBe('flow1');
        expect(result.name).toBe('Test Flow');
      });

      it('should preserve existing sessionVariables and add missing dates', () => {
        const now = new Date();
        const flowData = {
          id: 'flow1',
          name: 'Test Flow',
          nodes: [],
          edges: [],
          flowProperties: [],
          sessionVariables: [
            {
              id: 'var1',
              name: 'testVar',
              type: 'String',
              scope: 'Local',
              value: 'test',
              createdAt: now
              // missing updatedAt
            },
            {
              id: 'var2',
              name: 'testVar2',
              type: 'Integer',
              scope: 'Global',
              value: '42'
              // missing both dates
            }
          ]
        };

        const result = migrateFlowDataForSessionVariables(flowData);

        expect(result.sessionVariables).toHaveLength(2);
        expect(result.sessionVariables[0].createdAt).toEqual(now);
        expect(result.sessionVariables[0].updatedAt).toBeInstanceOf(Date);
        expect(result.sessionVariables[1].createdAt).toBeInstanceOf(Date);
        expect(result.sessionVariables[1].updatedAt).toBeInstanceOf(Date);
      });

      it('should handle string dates by converting to Date objects', () => {
        const dateString = '2023-01-01T00:00:00.000Z';
        const flowData = {
          id: 'flow1',
          name: 'Test Flow',
          nodes: [],
          edges: [],
          flowProperties: [],
          sessionVariables: [
            {
              id: 'var1',
              name: 'testVar',
              type: 'String',
              scope: 'Local',
              value: 'test',
              createdAt: dateString,
              updatedAt: dateString
            }
          ]
        };

        const result = migrateFlowDataForSessionVariables(flowData);

        expect(result.sessionVariables[0].createdAt).toBeInstanceOf(Date);
        expect(result.sessionVariables[0].updatedAt).toBeInstanceOf(Date);
        expect(result.sessionVariables[0].createdAt.toISOString()).toBe(dateString);
      });
    });

    describe('needsSessionVariableMigration', () => {
      it('should return true when sessionVariables field is missing', () => {
        const flowData = {
          id: 'flow1',
          name: 'Test Flow',
          nodes: [],
          edges: [],
          flowProperties: []
        };

        expect(needsSessionVariableMigration(flowData)).toBe(true);
      });

      it('should return true when session variables are missing dates', () => {
        const flowData = {
          id: 'flow1',
          name: 'Test Flow',
          nodes: [],
          edges: [],
          flowProperties: [],
          sessionVariables: [
            {
              id: 'var1',
              name: 'testVar',
              type: 'String',
              scope: 'Local',
              value: 'test'
              // missing dates
            }
          ]
        };

        expect(needsSessionVariableMigration(flowData)).toBe(true);
      });

      it('should return false when sessionVariables are properly structured', () => {
        const flowData = {
          id: 'flow1',
          name: 'Test Flow',
          nodes: [],
          edges: [],
          flowProperties: [],
          sessionVariables: [
            {
              id: 'var1',
              name: 'testVar',
              type: 'String',
              scope: 'Local',
              value: 'test',
              createdAt: new Date(),
              updatedAt: new Date()
            }
          ]
        };

        expect(needsSessionVariableMigration(flowData)).toBe(false);
      });
    });

    describe('migrateLegacySessionData', () => {
      it('should handle flow data with no legacy session patterns', () => {
        const flowData = {
          id: 'flow1',
          name: 'Test Flow',
          nodes: [],
          edges: [],
          flowProperties: []
        };

        const result = migrateLegacySessionData(flowData);

        expect(result.sessionVariables).toEqual([]);
        expect(result.migrationReport.legacyDataFound).toBe(false);
        expect(result.migrationReport.variablesMigrated).toBe(0);
        expect(result.migrationReport.validationErrors).toEqual([]);
      });
    });

    describe('validateSessionVariableData', () => {
      it('should validate correct session variables', () => {
        const sessionVariables: SessionVariable[] = [
          {
            id: 'var1',
            name: 'userName',
            type: 'String',
            scope: 'Local',
            value: 'John',
            createdAt: new Date(),
            updatedAt: new Date()
          },
          {
            id: 'var2',
            name: 'userAge',
            type: 'Integer',
            scope: 'Global',
            value: '25',
            createdAt: new Date(),
            updatedAt: new Date()
          }
        ];

        const result = validateSessionVariableData(sessionVariables);

        expect(result.isValid).toBe(true);
        expect(result.errors).toHaveLength(0);
      });

      it('should detect missing required fields', () => {
        const sessionVariables: SessionVariable[] = [
          {
            id: '',
            name: '',
            type: 'String',
            scope: 'Local',
            value: 'test',
            createdAt: new Date(),
            updatedAt: new Date()
          } as SessionVariable
        ];

        const result = validateSessionVariableData(sessionVariables);

        expect(result.isValid).toBe(false);
        expect(result.errors).toContain('Session variable 1: Missing ID');
        expect(result.errors).toContain('Session variable 1: Empty name');
      });

      it('should detect duplicate names', () => {
        const sessionVariables: SessionVariable[] = [
          {
            id: 'var1',
            name: 'duplicateName',
            type: 'String',
            scope: 'Local',
            value: 'test1',
            createdAt: new Date(),
            updatedAt: new Date()
          },
          {
            id: 'var2',
            name: 'duplicateName',
            type: 'Integer',
            scope: 'Global',
            value: '42',
            createdAt: new Date(),
            updatedAt: new Date()
          }
        ];

        const result = validateSessionVariableData(sessionVariables);

        expect(result.isValid).toBe(false);
        expect(result.errors).toContain('Duplicate session variable name: "duplicateName"');
      });

      it('should validate session variable types', () => {
        const sessionVariables: SessionVariable[] = [
          {
            id: 'var1',
            name: 'invalidType',
            type: 'InvalidType' as any,
            scope: 'Local',
            value: 'test',
            createdAt: new Date(),
            updatedAt: new Date()
          }
        ];

        const result = validateSessionVariableData(sessionVariables);

        expect(result.isValid).toBe(false);
        expect(result.errors).toContain('Session variable "invalidType": Invalid type "InvalidType"');
      });

      it('should validate session variable scopes', () => {
        const sessionVariables: SessionVariable[] = [
          {
            id: 'var1',
            name: 'invalidScope',
            type: 'String',
            scope: 'InvalidScope' as any,
            value: 'test',
            createdAt: new Date(),
            updatedAt: new Date()
          }
        ];

        const result = validateSessionVariableData(sessionVariables);

        expect(result.isValid).toBe(false);
        expect(result.errors).toContain('Session variable "invalidScope": Invalid scope "InvalidScope"');
      });

      it('should validate integer values', () => {
        const sessionVariables: SessionVariable[] = [
          {
            id: 'var1',
            name: 'invalidInt',
            type: 'Integer',
            scope: 'Local',
            value: 'not-a-number',
            createdAt: new Date(),
            updatedAt: new Date()
          }
        ];

        const result = validateSessionVariableData(sessionVariables);

        expect(result.isValid).toBe(false);
        expect(result.errors).toContain('Session variable "invalidInt": Invalid integer value "not-a-number"');
      });

      it('should validate float values', () => {
        const sessionVariables: SessionVariable[] = [
          {
            id: 'var1',
            name: 'invalidFloat',
            type: 'Float',
            scope: 'Local',
            value: 'not-a-float',
            createdAt: new Date(),
            updatedAt: new Date()
          }
        ];

        const result = validateSessionVariableData(sessionVariables);

        expect(result.isValid).toBe(false);
        expect(result.errors).toContain('Session variable "invalidFloat": Invalid float value "not-a-float"');
      });

      it('should validate boolean values', () => {
        const sessionVariables: SessionVariable[] = [
          {
            id: 'var1',
            name: 'invalidBool',
            type: 'Boolean',
            scope: 'Local',
            value: 'maybe',
            createdAt: new Date(),
            updatedAt: new Date()
          }
        ];

        const result = validateSessionVariableData(sessionVariables);

        expect(result.isValid).toBe(false);
        expect(result.errors).toContain('Session variable "invalidBool": Invalid boolean value "maybe"');
      });

      it('should validate JSON values for Map and Object types', () => {
        const sessionVariables: SessionVariable[] = [
          {
            id: 'var1',
            name: 'invalidMap',
            type: 'Map',
            scope: 'Local',
            value: 'invalid-json',
            createdAt: new Date(),
            updatedAt: new Date()
          },
          {
            id: 'var2',
            name: 'invalidObject',
            type: 'Object',
            scope: 'Local',
            value: '{invalid json}',
            createdAt: new Date(),
            updatedAt: new Date()
          }
        ];

        const result = validateSessionVariableData(sessionVariables);

        expect(result.isValid).toBe(false);
        expect(result.errors).toContain('Session variable "invalidMap": Invalid JSON value "invalid-json"');
        expect(result.errors).toContain('Session variable "invalidObject": Invalid JSON value "{invalid json}"');
      });

      it('should validate that Map values are objects', () => {
        const sessionVariables: SessionVariable[] = [
          {
            id: 'var1',
            name: 'arrayAsMap',
            type: 'Map',
            scope: 'Local',
            value: '["not", "an", "object"]',
            createdAt: new Date(),
            updatedAt: new Date()
          }
        ];

        const result = validateSessionVariableData(sessionVariables);

        expect(result.isValid).toBe(false);
        expect(result.errors).toContain('Session variable "arrayAsMap": Map value must be an object');
      });

      it('should validate dates', () => {
        const sessionVariables: SessionVariable[] = [
          {
            id: 'var1',
            name: 'invalidDates',
            type: 'String',
            scope: 'Local',
            value: 'test',
            createdAt: 'invalid-date' as any,
            updatedAt: null as any
          }
        ];

        const result = validateSessionVariableData(sessionVariables);

        expect(result.isValid).toBe(false);
        expect(result.errors).toContain('Session variable "invalidDates": Invalid or missing createdAt date');
        expect(result.errors).toContain('Session variable "invalidDates": Invalid or missing updatedAt date');
      });

      it('should allow empty values for all types', () => {
        const sessionVariables: SessionVariable[] = [
          {
            id: 'var1',
            name: 'emptyString',
            type: 'String',
            scope: 'Local',
            value: '',
            createdAt: new Date(),
            updatedAt: new Date()
          },
          {
            id: 'var2',
            name: 'emptyInt',
            type: 'Integer',
            scope: 'Local',
            value: '',
            createdAt: new Date(),
            updatedAt: new Date()
          }
        ];

        const result = validateSessionVariableData(sessionVariables);

        expect(result.isValid).toBe(true);
        expect(result.errors).toHaveLength(0);
      });
    });

    describe('validateCompleteFlowData', () => {
      it('should validate complete valid flow data', () => {
        const flowData: FlowData = {
          id: 'flow1',
          name: 'Test Flow',
          nodes: [],
          edges: [],
          flowProperties: [],
          sessionVariables: [
            {
              id: 'var1',
              name: 'testVar',
              type: 'String',
              scope: 'Local',
              value: 'test',
              createdAt: new Date(),
              updatedAt: new Date()
            }
          ]
        };

        const result = validateCompleteFlowData(flowData);

        expect(result.isValid).toBe(true);
        expect(result.errors).toHaveLength(0);
      });

      it('should detect missing flow data fields', () => {
        const flowData = {
          name: 'Test Flow',
          nodes: [],
          edges: [],
          flowProperties: [],
          sessionVariables: []
        } as FlowData;

        const result = validateCompleteFlowData(flowData);

        expect(result.isValid).toBe(false);
        expect(result.errors).toContain('Flow data: Missing ID');
      });

      it('should detect empty flow name', () => {
        const flowData: FlowData = {
          id: 'flow1',
          name: '',
          nodes: [],
          edges: [],
          flowProperties: [],
          sessionVariables: []
        };

        const result = validateCompleteFlowData(flowData);

        expect(result.isValid).toBe(false);
        expect(result.errors).toContain('Flow data: Missing or empty name');
      });

      it('should detect invalid array fields', () => {
        const flowData = {
          id: 'flow1',
          name: 'Test Flow',
          nodes: 'not-an-array',
          edges: null,
          flowProperties: undefined,
          sessionVariables: 'also-not-an-array'
        } as any;

        const result = validateCompleteFlowData(flowData);

        expect(result.isValid).toBe(false);
        expect(result.errors).toContain('Flow data: nodes must be an array');
        expect(result.errors).toContain('Flow data: edges must be an array');
        expect(result.errors).toContain('Flow data: flowProperties must be an array');
        expect(result.errors).toContain('Flow data: sessionVariables must be an array');
      });

      it('should validate both flow properties and session variables', () => {
        const flowData: FlowData = {
          id: 'flow1',
          name: 'Test Flow',
          nodes: [],
          edges: [],
          flowProperties: [
            {
              id: '',
              name: '',
              type: 'String',
              defaultValue: ''
            }
          ],
          sessionVariables: [
            {
              id: '',
              name: '',
              type: 'String',
              scope: 'Local',
              value: '',
              createdAt: new Date(),
              updatedAt: new Date()
            }
          ]
        };

        const result = validateCompleteFlowData(flowData);

        expect(result.isValid).toBe(false);
        expect(result.errors.some(e => e.includes('Flow property'))).toBe(true);
        expect(result.errors.some(e => e.includes('Session variable'))).toBe(true);
      });
    });
  });
});

  describe('Transition Migration', () => {
    describe('migrateTransitionsToConditional', () => {
      it('should add type "Always" to legacy transitions', () => {
        const flowData = {
          id: 'test-flow',
          name: 'Test Flow',
          nodes: [
            {
              id: 'node1',
              type: 'ask',
              x: 0,
              y: 0,
              selected: false,
              transitions: [
                { id: 'trans1', label: 'Yes', type: 'Always', targetNodeId: 'node2' },
                { id: 'trans2', label: 'No', type: 'Always', targetNodeId: 'node3' }
              ],
              managementInfo: [],
              prompts: [],
              propertyOverrides: []
            }
          ],
          edges: [],
          flowProperties: [],
          sessionVariables: []
        };

        const result = migrateTransitionsToConditional(flowData);

        expect(result.nodes[0].transitions).toHaveLength(2);
        expect(result.nodes[0].transitions[0].type).toBe('Always');
        expect(result.nodes[0].transitions[1].type).toBe('Always');
        expect(result.nodes[0].transitions[0].label).toBe('Yes');
        expect(result.nodes[0].transitions[1].label).toBe('No');
      });

      it('should not modify transitions that already have type', () => {
        const flowData = {
          id: 'test-flow',
          name: 'Test Flow',
          nodes: [
            {
              id: 'node1',
              type: 'ask',
              x: 0,
              y: 0,
              selected: false,
              transitions: [
                { id: 'trans1', label: 'Yes', type: 'Conditional', targetNodeId: 'node2' },
                { id: 'trans2', label: 'No', type: 'Otherwise', targetNodeId: 'node3' }
              ],
              managementInfo: [],
              prompts: [],
              propertyOverrides: []
            }
          ],
          edges: [],
          flowProperties: [],
          sessionVariables: []
        };

        const result = migrateTransitionsToConditional(flowData);

        expect(result.nodes[0].transitions[0].type).toBe('Conditional');
        expect(result.nodes[0].transitions[1].type).toBe('Otherwise');
      });

      it('should handle nodes without transitions', () => {
        const flowData = {
          id: 'test-flow',
          name: 'Test Flow',
          nodes: [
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
          ],
          edges: [],
          flowProperties: [],
          sessionVariables: []
        };

        const result = migrateTransitionsToConditional(flowData);

        expect(result.nodes[0].transitions).toHaveLength(0);
      });

      it('should handle nodes with null or undefined transitions', () => {
        const flowData = {
          id: 'test-flow',
          name: 'Test Flow',
          nodes: [
            {
              id: 'node1',
              type: 'ask',
              x: 0,
              y: 0,
              selected: false,
              transitions: null,
              managementInfo: [],
              prompts: [],
              propertyOverrides: []
            }
          ],
          edges: [],
          flowProperties: [],
          sessionVariables: []
        };

        const result = migrateTransitionsToConditional(flowData);

        expect(result.nodes[0].transitions).toBeNull();
      });
    });

    describe('needsTransitionMigration', () => {
      it('should return true for flows with legacy transitions', () => {
        const flowData = {
          nodes: [
            {
              transitions: [
                { id: 'trans1', label: 'Yes' } // Missing type
              ]
            }
          ]
        };

        expect(needsTransitionMigration(flowData)).toBe(true);
      });

      it('should return false for flows with modern transitions', () => {
        const flowData = {
          nodes: [
            {
              transitions: [
                { id: 'trans1', label: 'Yes', type: 'Always' }
              ]
            }
          ]
        };

        expect(needsTransitionMigration(flowData)).toBe(false);
      });

      it('should return false for flows without nodes', () => {
        const flowData = {};

        expect(needsTransitionMigration(flowData)).toBe(false);
      });

      it('should return false for flows with empty nodes array', () => {
        const flowData = { nodes: [] };

        expect(needsTransitionMigration(flowData)).toBe(false);
      });
    });

    describe('validateTransitionData', () => {
      it('should validate correct transition data', () => {
        const nodes: Node[] = [
          {
            id: 'node1',
            type: 'ask',
            x: 0,
            y: 0,
            selected: false,
            transitions: [
              {
                id: 'trans1',
                label: 'Always transition',
                type: 'Always',
                targetNodeId: 'node2'
              },
              {
                id: 'trans2',
                label: 'Conditional transition',
                type: 'Conditional',
                targetNodeId: 'node3',
                condition: {
                  id: 'cond1',
                  leftOperand: 'userName',
                  operator: 'equals',
                  rightOperand: 'admin'
                }
              }
            ],
            managementInfo: [],
            prompts: [],
            propertyOverrides: []
          }
        ];

        const result = validateTransitionData(nodes);

        expect(result.isValid).toBe(true);
        expect(result.errors).toHaveLength(0);
      });

      it('should detect missing transition IDs', () => {
        const nodes: Node[] = [
          {
            id: 'node1',
            type: 'ask',
            x: 0,
            y: 0,
            selected: false,
            transitions: [
              {
                id: '',
                label: 'Test',
                type: 'Always'
              }
            ],
            managementInfo: [],
            prompts: [],
            propertyOverrides: []
          }
        ];

        const result = validateTransitionData(nodes);

        expect(result.isValid).toBe(false);
        expect(result.errors).toContain('Node 1, transition 1: Missing transition ID');
      });

      it('should detect missing transition labels', () => {
        const nodes: Node[] = [
          {
            id: 'node1',
            type: 'ask',
            x: 0,
            y: 0,
            selected: false,
            transitions: [
              {
                id: 'trans1',
                label: '',
                type: 'Always'
              }
            ],
            managementInfo: [],
            prompts: [],
            propertyOverrides: []
          }
        ];

        const result = validateTransitionData(nodes);

        expect(result.isValid).toBe(false);
        expect(result.errors).toContain('Node 1, transition 1: Missing or empty label');
      });

      it('should detect invalid transition types', () => {
        const nodes: Node[] = [
          {
            id: 'node1',
            type: 'ask',
            x: 0,
            y: 0,
            selected: false,
            transitions: [
              {
                id: 'trans1',
                label: 'Test',
                type: 'InvalidType' as any
              }
            ],
            managementInfo: [],
            prompts: [],
            propertyOverrides: []
          }
        ];

        const result = validateTransitionData(nodes);

        expect(result.isValid).toBe(false);
        expect(result.errors).toContain('Node 1, transition 1: Invalid transition type "InvalidType"');
      });

      it('should detect missing conditions for conditional transitions', () => {
        const nodes: Node[] = [
          {
            id: 'node1',
            type: 'ask',
            x: 0,
            y: 0,
            selected: false,
            transitions: [
              {
                id: 'trans1',
                label: 'Test',
                type: 'Conditional'
                // Missing condition
              }
            ],
            managementInfo: [],
            prompts: [],
            propertyOverrides: []
          }
        ];

        const result = validateTransitionData(nodes);

        expect(result.isValid).toBe(false);
        expect(result.errors).toContain('Node 1, transition 1: Conditional transition missing condition');
      });

      it('should validate conditional expression fields', () => {
        const nodes: Node[] = [
          {
            id: 'node1',
            type: 'ask',
            x: 0,
            y: 0,
            selected: false,
            transitions: [
              {
                id: 'trans1',
                label: 'Test',
                type: 'Conditional',
                condition: {
                  id: '',
                  leftOperand: '',
                  operator: 'invalid_operator' as any,
                  rightOperand: ''
                }
              }
            ],
            managementInfo: [],
            prompts: [],
            propertyOverrides: []
          }
        ];

        const result = validateTransitionData(nodes);

        expect(result.isValid).toBe(false);
        expect(result.errors).toContain('Node 1, transition 1: Condition missing ID');
        expect(result.errors).toContain('Node 1, transition 1: Condition missing left operand');
        expect(result.errors).toContain('Node 1, transition 1: Invalid condition operator "invalid_operator"');
        expect(result.errors).toContain('Node 1, transition 1: Condition missing right operand');
      });

      it('should detect conditions on non-conditional transitions', () => {
        const nodes: Node[] = [
          {
            id: 'node1',
            type: 'ask',
            x: 0,
            y: 0,
            selected: false,
            transitions: [
              {
                id: 'trans1',
                label: 'Test',
                type: 'Always',
                condition: {
                  id: 'cond1',
                  leftOperand: 'test',
                  operator: 'equals',
                  rightOperand: 'value'
                }
              }
            ],
            managementInfo: [],
            prompts: [],
            propertyOverrides: []
          }
        ];

        const result = validateTransitionData(nodes);

        expect(result.isValid).toBe(false);
        expect(result.errors).toContain('Node 1, transition 1: Non-conditional transition should not have condition');
      });
    });
  });

  describe('Condition Migration', () => {
    describe('migrateConditionsToConditional', () => {
      it('should migrate string conditions to conditional format', () => {
        const flowData = {
          id: 'test-flow',
          name: 'Test Flow',
          nodes: [
            {
              id: 'node1',
              type: 'ask',
              x: 0,
              y: 0,
              selected: false,
              transitions: [],
              managementInfo: [
                { id: 'mi1', condition: 'someCondition', event: 'EVENT1', eventData: 'data1' }
              ],
              prompts: [
                { id: 'prompt1', promptGroup: 'Audio-Initial', condition: 'promptCondition', prompt: 'Hello' }
              ],
              propertyOverrides: []
            }
          ],
          edges: [],
          flowProperties: [],
          sessionVariables: []
        };

        const result = migrateConditionsToConditional(flowData);

        expect(result.nodes[0].managementInfo[0].condition).toEqual({
          type: 'Conditional',
          conditionalExpression: {
            id: expect.any(String),
            leftOperand: 'someCondition',
            operator: 'equals',
            rightOperand: 'true'
          }
        });

        expect(result.nodes[0].prompts[0].condition).toEqual({
          type: 'Conditional',
          conditionalExpression: {
            id: expect.any(String),
            leftOperand: 'promptCondition',
            operator: 'equals',
            rightOperand: 'true'
          }
        });
      });

      it('should migrate empty string conditions to Always type', () => {
        const flowData = {
          id: 'test-flow',
          name: 'Test Flow',
          nodes: [
            {
              id: 'node1',
              type: 'ask',
              x: 0,
              y: 0,
              selected: false,
              transitions: [],
              managementInfo: [
                { id: 'mi1', condition: '', event: 'EVENT1', eventData: 'data1' }
              ],
              prompts: [
                { id: 'prompt1', promptGroup: 'Audio-Initial', condition: '   ', prompt: 'Hello' }
              ],
              propertyOverrides: []
            }
          ],
          edges: [],
          flowProperties: [],
          sessionVariables: []
        };

        const result = migrateConditionsToConditional(flowData);

        expect(result.nodes[0].managementInfo[0].condition).toEqual({
          type: 'Always'
        });

        expect(result.nodes[0].prompts[0].condition).toEqual({
          type: 'Always'
        });
      });

      it('should not modify conditions that are already in new format', () => {
        const flowData = {
          id: 'test-flow',
          name: 'Test Flow',
          nodes: [
            {
              id: 'node1',
              type: 'ask',
              x: 0,
              y: 0,
              selected: false,
              transitions: [],
              managementInfo: [
                { 
                  id: 'mi1', 
                  condition: { type: 'Never' }, 
                  event: 'EVENT1', 
                  eventData: 'data1' 
                }
              ],
              prompts: [
                { 
                  id: 'prompt1', 
                  promptGroup: 'Audio-Initial', 
                  condition: { type: 'Always' }, 
                  prompt: 'Hello' 
                }
              ],
              propertyOverrides: []
            }
          ],
          edges: [],
          flowProperties: [],
          sessionVariables: []
        };

        const result = migrateConditionsToConditional(flowData);

        expect(result.nodes[0].managementInfo[0].condition).toEqual({ type: 'Never' });
        expect(result.nodes[0].prompts[0].condition).toEqual({ type: 'Always' });
      });

      it('should handle nodes without managementInfo or prompts', () => {
        const flowData = {
          id: 'test-flow',
          name: 'Test Flow',
          nodes: [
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
          ],
          edges: [],
          flowProperties: [],
          sessionVariables: []
        };

        const result = migrateConditionsToConditional(flowData);

        expect(result.nodes[0].managementInfo).toEqual([]);
        expect(result.nodes[0].prompts).toEqual([]);
      });
    });

    describe('needsConditionMigration', () => {
      it('should return true for flows with string conditions', () => {
        const flowData = {
          nodes: [
            {
              managementInfo: [
                { condition: 'stringCondition' }
              ],
              prompts: [
                { condition: 'anotherStringCondition' }
              ]
            }
          ]
        };

        expect(needsConditionMigration(flowData)).toBe(true);
      });

      it('should return false for flows with new condition format', () => {
        const flowData = {
          nodes: [
            {
              managementInfo: [
                { condition: { type: 'Always' } }
              ],
              prompts: [
                { condition: { type: 'Conditional' } }
              ]
            }
          ]
        };

        expect(needsConditionMigration(flowData)).toBe(false);
      });

      it('should return false for flows without nodes', () => {
        const flowData = {};

        expect(needsConditionMigration(flowData)).toBe(false);
      });

      it('should return false for flows with empty nodes array', () => {
        const flowData = { nodes: [] };

        expect(needsConditionMigration(flowData)).toBe(false);
      });
    });

    describe('validateConditionData', () => {
      it('should validate correct condition data', () => {
        const nodes: Node[] = [
          {
            id: 'node1',
            type: 'ask',
            x: 0,
            y: 0,
            selected: false,
            transitions: [],
            managementInfo: [
              {
                id: 'mi1',
                condition: {
                  type: 'Conditional',
                  conditionalExpression: {
                    id: 'cond1',
                    leftOperand: 'userName',
                    operator: 'equals',
                    rightOperand: 'admin'
                  }
                },
                event: 'EVENT1',
                eventData: 'data1'
              }
            ],
            prompts: [
              {
                id: 'prompt1',
                promptGroup: 'Audio-Initial',
                condition: { type: 'Always' },
                prompt: 'Hello'
              }
            ],
            propertyOverrides: []
          }
        ];

        const result = validateConditionData(nodes);

        expect(result.isValid).toBe(true);
        expect(result.errors).toHaveLength(0);
      });

      it('should detect missing condition types', () => {
        const nodes: Node[] = [
          {
            id: 'node1',
            type: 'ask',
            x: 0,
            y: 0,
            selected: false,
            transitions: [],
            managementInfo: [
              {
                id: 'mi1',
                condition: {} as any,
                event: 'EVENT1',
                eventData: 'data1'
              }
            ],
            prompts: [],
            propertyOverrides: []
          }
        ];

        const result = validateConditionData(nodes);

        expect(result.isValid).toBe(false);
        expect(result.errors).toContain('Node 1, management info 1: Missing condition type');
      });

      it('should detect invalid condition types', () => {
        const nodes: Node[] = [
          {
            id: 'node1',
            type: 'ask',
            x: 0,
            y: 0,
            selected: false,
            transitions: [],
            managementInfo: [],
            prompts: [
              {
                id: 'prompt1',
                promptGroup: 'Audio-Initial',
                condition: { type: 'InvalidType' as any },
                prompt: 'Hello'
              }
            ],
            propertyOverrides: []
          }
        ];

        const result = validateConditionData(nodes);

        expect(result.isValid).toBe(false);
        expect(result.errors).toContain('Node 1, prompt 1: Invalid condition type "InvalidType"');
      });

      it('should detect missing conditional expressions', () => {
        const nodes: Node[] = [
          {
            id: 'node1',
            type: 'ask',
            x: 0,
            y: 0,
            selected: false,
            transitions: [],
            managementInfo: [
              {
                id: 'mi1',
                condition: { type: 'Conditional' },
                event: 'EVENT1',
                eventData: 'data1'
              }
            ],
            prompts: [],
            propertyOverrides: []
          }
        ];

        const result = validateConditionData(nodes);

        expect(result.isValid).toBe(false);
        expect(result.errors).toContain('Node 1, management info 1: Conditional condition missing expression');
      });

      it('should validate conditional expression fields', () => {
        const nodes: Node[] = [
          {
            id: 'node1',
            type: 'ask',
            x: 0,
            y: 0,
            selected: false,
            transitions: [],
            managementInfo: [],
            prompts: [
              {
                id: 'prompt1',
                promptGroup: 'Audio-Initial',
                condition: {
                  type: 'Conditional',
                  conditionalExpression: {
                    id: '',
                    leftOperand: '',
                    operator: 'invalid_operator' as any,
                    rightOperand: ''
                  }
                },
                prompt: 'Hello'
              }
            ],
            propertyOverrides: []
          }
        ];

        const result = validateConditionData(nodes);

        expect(result.isValid).toBe(false);
        expect(result.errors).toContain('Node 1, prompt 1: Conditional expression missing ID');
        expect(result.errors).toContain('Node 1, prompt 1: Conditional expression missing left operand');
        expect(result.errors).toContain('Node 1, prompt 1: Invalid conditional expression operator "invalid_operator"');
        expect(result.errors).toContain('Node 1, prompt 1: Conditional expression missing right operand');
      });

      it('should detect expressions on non-conditional conditions', () => {
        const nodes: Node[] = [
          {
            id: 'node1',
            type: 'ask',
            x: 0,
            y: 0,
            selected: false,
            transitions: [],
            managementInfo: [
              {
                id: 'mi1',
                condition: {
                  type: 'Always',
                  conditionalExpression: {
                    id: 'cond1',
                    leftOperand: 'test',
                    operator: 'equals',
                    rightOperand: 'value'
                  }
                },
                event: 'EVENT1',
                eventData: 'data1'
              }
            ],
            prompts: [],
            propertyOverrides: []
          }
        ];

        const result = validateConditionData(nodes);

        expect(result.isValid).toBe(false);
        expect(result.errors).toContain('Node 1, management info 1: Non-conditional condition should not have expression');
      });
    });
  });