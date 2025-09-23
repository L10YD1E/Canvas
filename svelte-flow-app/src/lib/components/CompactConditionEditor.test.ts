import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent, screen } from '@testing-library/svelte';
import '@testing-library/jest-dom';
import CompactConditionEditor from './CompactConditionEditor.svelte';
import type { ConditionExpression, FlowProperty, SessionVariable } from '../types';

describe('CompactConditionEditor', () => {
  const mockFlowProperties: FlowProperty[] = [
    {
      id: 'prop1',
      name: 'userName',
      type: 'String',
      defaultValue: '',
      description: 'User name property'
    },
    {
      id: 'prop2',
      name: 'userAge',
      type: 'Integer',
      defaultValue: '0'
    }
  ];

  const mockSessionVariables: SessionVariable[] = [
    {
      id: 'sv1',
      name: 'currentUser',
      type: 'String',
      scope: 'Local',
      value: '',
      createdAt: new Date(),
      updatedAt: new Date()
    },
    {
      id: 'sv2',
      name: 'isLoggedIn',
      type: 'Boolean',
      scope: 'Global',
      value: 'false',
      createdAt: new Date(),
      updatedAt: new Date()
    }
  ];

  const mockCondition: ConditionExpression = {
    type: 'Conditional',
    conditionalExpression: {
      id: 'cond1',
      leftOperand: 'userName',
      operator: 'equals',
      rightOperand: 'admin'
    }
  };

  it('renders with condition expression values', () => {
    const { container } = render(CompactConditionEditor, {
      props: {
        condition: mockCondition,
        flowProperties: mockFlowProperties,
        sessionVariables: mockSessionVariables
      }
    });

    expect(container).toBeTruthy();
  });

  it('handles legacy string conditions', () => {
    const { container } = render(CompactConditionEditor, {
      props: {
        condition: 'someCondition',
        flowProperties: mockFlowProperties,
        sessionVariables: mockSessionVariables
      }
    });

    // Should render without errors
    expect(container).toBeTruthy();
  });

  it('handles empty string conditions as Always type', () => {
    const { container } = render(CompactConditionEditor, {
      props: {
        condition: '',
        flowProperties: mockFlowProperties,
        sessionVariables: mockSessionVariables
      }
    });

    // Should render without errors
    expect(container).toBeTruthy();
  });

  it('allows changing condition type', async () => {
    render(CompactConditionEditor, {
      props: {
        condition: { type: 'Always' },
        flowProperties: mockFlowProperties,
        sessionVariables: mockSessionVariables
      }
    });

    const typeSelect = screen.getByDisplayValue('Always');
    expect(typeSelect).toBeInTheDocument();

    await fireEvent.change(typeSelect, { target: { value: 'Conditional' } });
    expect(typeSelect).toHaveValue('Conditional');
  });

  it('shows conditional expression inputs when type is Conditional', async () => {
    render(CompactConditionEditor, {
      props: {
        condition: mockCondition,
        flowProperties: mockFlowProperties,
        sessionVariables: mockSessionVariables
      }
    });

    // Should show the conditional expression grid
    const leftOperandInput = screen.getByDisplayValue('userName');
    const operatorSelect = screen.getByDisplayValue('equals');
    const rightOperandInput = screen.getByDisplayValue('admin');

    expect(leftOperandInput).toBeInTheDocument();
    expect(operatorSelect).toBeInTheDocument();
    expect(rightOperandInput).toBeInTheDocument();
  });

  it('hides right operand for operators that do not require it', async () => {
    const conditionWithEmptyOperator: ConditionExpression = {
      type: 'Conditional',
      conditionalExpression: {
        id: 'cond1',
        leftOperand: 'userName',
        operator: 'is_empty',
        rightOperand: ''
      }
    };

    render(CompactConditionEditor, {
      props: {
        condition: conditionWithEmptyOperator,
        flowProperties: mockFlowProperties,
        sessionVariables: mockSessionVariables
      }
    });

    // Should show a dash instead of right operand input
    expect(screen.getByText('—')).toBeInTheDocument();
    expect(screen.queryByPlaceholderText('Value')).not.toBeInTheDocument();
  });

  it('provides datalist with available variables', () => {
    render(CompactConditionEditor, {
      props: {
        condition: mockCondition,
        flowProperties: mockFlowProperties,
        sessionVariables: mockSessionVariables
      }
    });

    const datalist = document.querySelector('datalist');
    expect(datalist).toBeInTheDocument();

    const options = datalist?.querySelectorAll('option');
    expect(options).toHaveLength(4); // 2 properties + 2 session variables
  });

  it('allows changing left operand value', async () => {
    render(CompactConditionEditor, {
      props: {
        condition: mockCondition,
        flowProperties: mockFlowProperties,
        sessionVariables: mockSessionVariables
      }
    });

    const leftOperandInput = screen.getByDisplayValue('userName');
    expect(leftOperandInput).toHaveValue('userName');

    await fireEvent.input(leftOperandInput, { target: { value: 'userAge' } });
    expect(leftOperandInput).toHaveValue('userAge');
  });

  it('allows changing operator value', async () => {
    render(CompactConditionEditor, {
      props: {
        condition: mockCondition,
        flowProperties: mockFlowProperties,
        sessionVariables: mockSessionVariables
      }
    });

    const operatorSelect = screen.getByDisplayValue('=');
    expect(operatorSelect).toHaveValue('equals');

    await fireEvent.change(operatorSelect, { target: { value: 'greater_than' } });
    expect(operatorSelect).toHaveValue('greater_than');
  });

  it('allows changing right operand value', async () => {
    render(CompactConditionEditor, {
      props: {
        condition: mockCondition,
        flowProperties: mockFlowProperties,
        sessionVariables: mockSessionVariables
      }
    });

    const rightOperandInput = screen.getByDisplayValue('admin');
    expect(rightOperandInput).toHaveValue('admin');

    await fireEvent.input(rightOperandInput, { target: { value: 'user' } });
    expect(rightOperandInput).toHaveValue('user');
  });

  it('works with empty properties and session variables arrays', () => {
    const { container } = render(CompactConditionEditor, {
      props: {
        condition: mockCondition,
        flowProperties: [],
        sessionVariables: []
      }
    });

    expect(container).toBeTruthy();

    const datalist = document.querySelector('datalist');
    const options = datalist?.querySelectorAll('option');
    expect(options).toHaveLength(0);
  });
});