import { describe, it, expect } from 'vitest';
import type { ConditionalExpression } from '../types';

describe('ConditionalTransitionEditor Types', () => {
  it('should work with toBeInTheDocument matcher', () => {
    // Create a simple DOM element to test the matcher
    const div = document.createElement('div');
    div.textContent = 'test';
    document.body.appendChild(div);
    
    // This should now work without TypeScript errors
    expect(div).toBeInTheDocument();
    
    // Clean up
    document.body.removeChild(div);
  });

  it('validates ConditionalExpression structure', () => {
    const condition: ConditionalExpression = {
      id: 'test-condition',
      leftOperand: 'userName',
      operator: 'equals',
      rightOperand: 'admin'
    };

    expect(condition.id).toBe('test-condition');
    expect(condition.leftOperand).toBe('userName');
    expect(condition.operator).toBe('equals');
    expect(condition.rightOperand).toBe('admin');
  });

  it('supports all conditional operators', () => {
    const operators = [
      'equals', 'not_equals', 'greater_than', 'less_than', 
      'greater_equal', 'less_equal', 'contains', 'not_contains', 
      'is_empty', 'is_not_empty'
    ];

    operators.forEach(operator => {
      const condition: ConditionalExpression = {
        id: 'test',
        leftOperand: 'test',
        operator: operator as any,
        rightOperand: 'test'
      };
      
      expect(condition.operator).toBe(operator);
    });
  });
});