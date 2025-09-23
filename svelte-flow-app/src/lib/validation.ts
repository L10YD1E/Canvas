import type { FlowProperty, PropertyType, SessionVariable, SessionVariableType, SessionScope } from './types';

export interface ValidationResult {
	isValid: boolean;
	error: string;
}

export interface PropertyValidationResult {
	name: ValidationResult;
	defaultValue: ValidationResult;
	overall: ValidationResult;
}

export interface SessionVariableValidationResult {
	name: ValidationResult;
	value: ValidationResult;
	scope: ValidationResult;
	overall: ValidationResult;
}

/**
 * Validates a property value based on its type
 */
export function validatePropertyValue(value: string, type: PropertyType, allowEmpty: boolean = true): ValidationResult {
	// Handle empty values
	if (!value.trim()) {
		if (allowEmpty) {
			return { isValid: true, error: '' };
		} else {
			return { isValid: false, error: 'Value is required' };
		}
	}

	switch (type) {
		case 'Integer':
			return validateIntegerValue(value);
		case 'Boolean':
			return validateBooleanValue(value);
		case 'String':
			return validateStringValue(value);
		case 'Map':
			return validateMapValue(value);
		case 'Object':
			return validateObjectValue(value);
		default:
			return { isValid: false, error: 'Unknown property type' };
	}
}

/**
 * Validates a session variable value based on its type
 */
export function validateSessionVariableValue(value: string, type: SessionVariableType, allowEmpty: boolean = true): ValidationResult {
	// Handle empty values
	if (!value.trim()) {
		if (allowEmpty) {
			return { isValid: true, error: '' };
		} else {
			return { isValid: false, error: 'Value is required' };
		}
	}

	switch (type) {
		case 'String':
			return validateStringValue(value);
		case 'Boolean':
			return validateBooleanValue(value);
		case 'Integer':
			return validateIntegerValue(value);
		case 'Float':
			return validateFloatValue(value);
		case 'Map':
			return validateMapValue(value);
		case 'Object':
			return validateObjectValue(value);
		default:
			return { isValid: false, error: 'Unknown session variable type' };
	}
}

/**
 * Validates an integer value
 */
export function validateIntegerValue(value: string): ValidationResult {
	const trimmedValue = value.trim();
	
	if (!trimmedValue) {
		return { isValid: true, error: '' };
	}

	// Check if it's a valid integer
	const num = parseInt(trimmedValue, 10);
	
	if (isNaN(num)) {
		return { isValid: false, error: 'Must be a valid integer' };
	}

	// Check if the string representation matches (no decimals, extra characters, etc.)
	if (num.toString() !== trimmedValue) {
		return { isValid: false, error: 'Must be a valid integer without decimals' };
	}

	// Check for reasonable bounds (prevent extremely large numbers that could cause issues)
	if (num < -2147483648 || num > 2147483647) {
		return { isValid: false, error: 'Integer value is out of range' };
	}

	return { isValid: true, error: '' };
}

/**
 * Validates a boolean value
 */
export function validateBooleanValue(value: string): ValidationResult {
	const trimmedValue = value.trim().toLowerCase();
	
	if (!trimmedValue) {
		return { isValid: true, error: '' };
	}

	if (trimmedValue !== 'true' && trimmedValue !== 'false') {
		return { isValid: false, error: 'Must be "true" or "false"' };
	}

	return { isValid: true, error: '' };
}

/**
 * Validates a string value
 */
export function validateStringValue(value: string): ValidationResult {
	// Strings are generally always valid, but we can add constraints if needed
	// For now, we'll just check for reasonable length
	if (value.length > 10000) {
		return { isValid: false, error: 'String value is too long (maximum 10,000 characters)' };
	}

	return { isValid: true, error: '' };
}

/**
 * Validates a float value
 */
export function validateFloatValue(value: string): ValidationResult {
	const trimmedValue = value.trim();
	
	if (!trimmedValue) {
		return { isValid: true, error: '' };
	}

	// Check if it's a valid number (including decimals)
	const num = parseFloat(trimmedValue);
	
	if (isNaN(num)) {
		return { isValid: false, error: 'Must be a valid decimal number' };
	}

	// Check if the entire string was consumed by parseFloat
	// This prevents cases like '12.34abc' from being considered valid
	if (num.toString() !== trimmedValue && parseFloat(trimmedValue).toString() !== trimmedValue) {
		// Use a regex to validate the format more strictly
		const floatPattern = /^-?\d+(\.\d+)?$/;
		if (!floatPattern.test(trimmedValue)) {
			return { isValid: false, error: 'Must be a valid decimal number' };
		}
	}

	// Check if the value is finite (not Infinity or -Infinity)
	if (!isFinite(num)) {
		return { isValid: false, error: 'Number value must be finite' };
	}

	// Check for reasonable bounds to prevent extremely large numbers
	if (num < -Number.MAX_SAFE_INTEGER || num > Number.MAX_SAFE_INTEGER) {
		return { isValid: false, error: 'Number value is out of safe range' };
	}

	return { isValid: true, error: '' };
}

/**
 * Validates a Map value (JSON object with string keys and values)
 */
export function validateMapValue(value: string): ValidationResult {
	const trimmedValue = value.trim();
	
	if (!trimmedValue) {
		return { isValid: true, error: '' };
	}

	let parsed: any;
	try {
		parsed = JSON.parse(trimmedValue);
	} catch (error) {
		return { isValid: false, error: 'Must be valid JSON' };
	}

	// Check if it's an object (not array, null, etc.)
	if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
		return { isValid: false, error: 'Must be a JSON object with key-value pairs' };
	}

	// Validate that all keys are strings and all values are strings
	for (const [key, val] of Object.entries(parsed)) {
		if (typeof key !== 'string') {
			return { isValid: false, error: 'All keys must be strings' };
		}
		
		if (key.trim() === '') {
			return { isValid: false, error: 'Keys cannot be empty strings' };
		}
		
		if (typeof val !== 'string') {
			return { isValid: false, error: 'All values must be strings' };
		}
	}

	// Check for reasonable size limits
	const keyCount = Object.keys(parsed).length;
	if (keyCount > 1000) {
		return { isValid: false, error: 'Map cannot have more than 1000 entries' };
	}

	return { isValid: true, error: '' };
}

/**
 * Validates an Object value (any valid JSON)
 */
export function validateObjectValue(value: string): ValidationResult {
	const trimmedValue = value.trim();
	
	if (!trimmedValue) {
		return { isValid: true, error: '' };
	}

	try {
		JSON.parse(trimmedValue);
	} catch (error) {
		const errorMessage = error instanceof Error ? error.message : 'Invalid JSON';
		return { isValid: false, error: `Invalid JSON: ${errorMessage}` };
	}

	// Check for reasonable size limits
	if (trimmedValue.length > 100000) {
		return { isValid: false, error: 'JSON object is too large (maximum 100,000 characters)' };
	}

	return { isValid: true, error: '' };
}

/**
 * Validates a property name
 */
export function validatePropertyName(name: string): ValidationResult {
	const trimmedName = name.trim();

	if (!trimmedName) {
		return { isValid: false, error: 'Property name is required' };
	}

	// Check length
	if (trimmedName.length > 100) {
		return { isValid: false, error: 'Property name is too long (maximum 100 characters)' };
	}

	// Check format: must start with letter or underscore, followed by letters, numbers, or underscores
	const namePattern = /^[a-zA-Z_][a-zA-Z0-9_]*$/;
	if (!namePattern.test(trimmedName)) {
		return { 
			isValid: false, 
			error: 'Property name must start with a letter or underscore and contain only letters, numbers, and underscores' 
		};
	}

	// Check for reserved words (common programming keywords)
	const reservedWords = [
		'if', 'else', 'for', 'while', 'do', 'switch', 'case', 'default', 'break', 'continue',
		'function', 'return', 'var', 'let', 'const', 'class', 'extends', 'import', 'export',
		'true', 'false', 'null', 'undefined', 'this', 'super', 'new', 'delete', 'typeof',
		'instanceof', 'in', 'of', 'try', 'catch', 'finally', 'throw', 'async', 'await'
	];

	if (reservedWords.includes(trimmedName.toLowerCase())) {
		return { isValid: false, error: 'Property name cannot be a reserved word' };
	}

	return { isValid: true, error: '' };
}

/**
 * Validates a session variable name
 */
export function validateSessionVariableName(name: string): ValidationResult {
	// Session variable names follow the same rules as property names
	return validatePropertyName(name);
}

/**
 * Validates a session variable scope
 */
export function validateSessionVariableScope(scope: string): ValidationResult {
	const validScopes: SessionScope[] = ['Local', 'Global'];
	
	if (!validScopes.includes(scope as SessionScope)) {
		return { isValid: false, error: 'Scope must be either "Local" or "Global"' };
	}

	return { isValid: true, error: '' };
}

/**
 * Validates a complete property definition
 */
export function validateProperty(property: FlowProperty, existingProperties: FlowProperty[] = []): PropertyValidationResult {
	const nameValidation = validatePropertyName(property.name);
	const defaultValueValidation = validatePropertyValue(property.defaultValue, property.type, true);

	// Check for duplicate names
	let nameError = nameValidation.error;
	if (nameValidation.isValid) {
		const duplicateName = existingProperties.find(p => 
			p.id !== property.id && 
			p.name.trim().toLowerCase() === property.name.trim().toLowerCase()
		);
		if (duplicateName) {
			nameError = 'Property name already exists';
		}
	}

	const finalNameValidation: ValidationResult = {
		isValid: nameValidation.isValid && !nameError,
		error: nameError
	};

	const overallValid = finalNameValidation.isValid && defaultValueValidation.isValid;

	return {
		name: finalNameValidation,
		defaultValue: defaultValueValidation,
		overall: {
			isValid: overallValid,
			error: overallValid ? '' : 'Property has validation errors'
		}
	};
}

/**
 * Validates multiple properties for form submission
 */
export function validatePropertiesForSubmission(properties: FlowProperty[]): {
	isValid: boolean;
	errors: { [propertyId: string]: PropertyValidationResult };
	globalErrors: string[];
} {
	const errors: { [propertyId: string]: PropertyValidationResult } = {};
	const globalErrors: string[] = [];
	let overallValid = true;

	// Validate each property
	properties.forEach(property => {
		const validation = validateProperty(property, properties);
		if (!validation.overall.isValid) {
			errors[property.id] = validation;
			overallValid = false;
		}
	});

	// Check for global issues
	if (properties.length === 0) {
		globalErrors.push('At least one property is required');
		overallValid = false;
	}

	// Check for duplicate names across all properties
	const nameMap = new Map<string, FlowProperty[]>();
	properties.forEach(property => {
		const normalizedName = property.name.trim().toLowerCase();
		if (!nameMap.has(normalizedName)) {
			nameMap.set(normalizedName, []);
		}
		nameMap.get(normalizedName)!.push(property);
	});

	nameMap.forEach((propertiesWithSameName, name) => {
		if (propertiesWithSameName.length > 1 && name) {
			propertiesWithSameName.forEach(property => {
				if (!errors[property.id]) {
					errors[property.id] = {
						name: { isValid: false, error: 'Duplicate property name' },
						defaultValue: { isValid: true, error: '' },
						overall: { isValid: false, error: 'Property has validation errors' }
					};
				} else {
					errors[property.id].name = { isValid: false, error: 'Duplicate property name' };
					errors[property.id].overall.isValid = false;
				}
			});
			overallValid = false;
		}
	});

	return {
		isValid: overallValid,
		errors,
		globalErrors
	};
}

/**
 * Validates a complete session variable definition
 */
export function validateSessionVariable(sessionVariable: SessionVariable, existingVariables: SessionVariable[] = []): SessionVariableValidationResult {
	const nameValidation = validateSessionVariableName(sessionVariable.name);
	const valueValidation = validateSessionVariableValue(sessionVariable.value, sessionVariable.type, true);
	const scopeValidation = validateSessionVariableScope(sessionVariable.scope);

	// Check for duplicate names
	let nameError = nameValidation.error;
	if (nameValidation.isValid) {
		const duplicateName = existingVariables.find(v => 
			v.id !== sessionVariable.id && 
			v.name.trim().toLowerCase() === sessionVariable.name.trim().toLowerCase()
		);
		if (duplicateName) {
			nameError = 'Session variable name already exists';
		}
	}

	const finalNameValidation: ValidationResult = {
		isValid: nameValidation.isValid && !nameError,
		error: nameError
	};

	const overallValid = finalNameValidation.isValid && valueValidation.isValid && scopeValidation.isValid;

	return {
		name: finalNameValidation,
		value: valueValidation,
		scope: scopeValidation,
		overall: {
			isValid: overallValid,
			error: overallValid ? '' : 'Session variable has validation errors'
		}
	};
}

/**
 * Validates multiple session variables for form submission
 */
export function validateSessionVariablesForSubmission(sessionVariables: SessionVariable[]): {
	isValid: boolean;
	errors: { [variableId: string]: SessionVariableValidationResult };
	globalErrors: string[];
} {
	const errors: { [variableId: string]: SessionVariableValidationResult } = {};
	const globalErrors: string[] = [];
	let overallValid = true;

	// Validate each session variable
	sessionVariables.forEach(variable => {
		const validation = validateSessionVariable(variable, sessionVariables);
		if (!validation.overall.isValid) {
			errors[variable.id] = validation;
			overallValid = false;
		}
	});

	// Check for duplicate names across all variables
	const nameMap = new Map<string, SessionVariable[]>();
	sessionVariables.forEach(variable => {
		const normalizedName = variable.name.trim().toLowerCase();
		if (!nameMap.has(normalizedName)) {
			nameMap.set(normalizedName, []);
		}
		nameMap.get(normalizedName)!.push(variable);
	});

	nameMap.forEach((variablesWithSameName, name) => {
		if (variablesWithSameName.length > 1 && name) {
			variablesWithSameName.forEach(variable => {
				if (!errors[variable.id]) {
					errors[variable.id] = {
						name: { isValid: false, error: 'Duplicate session variable name' },
						value: { isValid: true, error: '' },
						scope: { isValid: true, error: '' },
						overall: { isValid: false, error: 'Session variable has validation errors' }
					};
				} else {
					errors[variable.id].name = { isValid: false, error: 'Duplicate session variable name' };
					errors[variable.id].overall.isValid = false;
				}
			});
			overallValid = false;
		}
	});

	return {
		isValid: overallValid,
		errors,
		globalErrors
	};
}

/**
 * Gets the default value for a property type
 */
export function getDefaultValueForType(type: PropertyType): string {
	switch (type) {
		case 'Integer':
			return '0';
		case 'Boolean':
			return 'false';
		case 'String':
			return '';
		case 'Map':
			return '{}';
		case 'Object':
			return '{}';
		default:
			return '';
	}
}

/**
 * Gets the default value for a session variable type
 */
export function getDefaultValueForSessionVariableType(type: SessionVariableType): string {
	switch (type) {
		case 'String':
			return '';
		case 'Boolean':
			return 'false';
		case 'Integer':
			return '0';
		case 'Float':
			return '0.0';
		case 'Map':
			return '{}';
		case 'Object':
			return '{}';
		default:
			return '';
	}
}

/**
 * Validates property overrides for a node
 */
export function validatePropertyOverrides(
	overrides: { propertyId: string; value: string }[],
	flowProperties: FlowProperty[]
): { isValid: boolean; errors: { [propertyId: string]: string } } {
	const errors: { [propertyId: string]: string } = {};
	let isValid = true;

	overrides.forEach(override => {
		const property = flowProperties.find(p => p.id === override.propertyId);
		if (!property) {
			errors[override.propertyId] = 'Property not found';
			isValid = false;
			return;
		}

		const validation = validatePropertyValue(override.value, property.type, false);
		if (!validation.isValid) {
			errors[override.propertyId] = validation.error;
			isValid = false;
		}
	});

	return { isValid, errors };
}