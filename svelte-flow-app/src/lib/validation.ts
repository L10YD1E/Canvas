import type { FlowProperty, PropertyType } from './types';

export interface ValidationResult {
	isValid: boolean;
	error: string;
}

export interface PropertyValidationResult {
	name: ValidationResult;
	defaultValue: ValidationResult;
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
		default:
			return { isValid: false, error: 'Unknown property type' };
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