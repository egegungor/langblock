<?php
/**
 * Shared server-side sanitization, CSS token validation, and responsive width helpers.
 *
 * @package LangBlock
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Sanitizes an integer attribute using absint() while preserving zero and clamping bounds.
 *
 * @param mixed $value   Raw attribute value.
 * @param int   $default Default fallback integer.
 * @param int   $min     Minimum allowed integer (0 or greater).
 * @param int   $max     Maximum allowed integer.
 * @return int
 */
function langblock_clamp_int( $value, int $default, int $min, int $max ): int {
	if ( null === $value || '' === $value || ! is_numeric( $value ) ) {
		return $default;
	}

	$int_value = intval( $value );
	if ( $int_value < 0 ) {
		return max( 0, $min );
	}

	return max( $min, min( $max, absint( $int_value ) ) );
}

/**
 * Validates an optional non-negative integer attribute (-1, null, or empty means unset).
 *
 * @param mixed $value Raw attribute value.
 * @param int   $min   Minimum allowed integer (0 or greater).
 * @param int   $max   Maximum allowed integer.
 * @return int|null
 */
function langblock_clamp_optional_int( $value, int $min, int $max ): ?int {
	if ( null === $value || '' === $value || ! is_numeric( $value ) ) {
		return null;
	}

	$int_value = intval( $value );
	if ( $int_value < 0 ) {
		return null;
	}

	return max( $min, min( $max, absint( $int_value ) ) );
}

/**
 * Clamps a float and formats it with a locale-safe dot decimal separator.
 *
 * @param mixed $value    Raw numeric input.
 * @param float $default  Default fallback float.
 * @param float $min      Minimum allowed float.
 * @param float $max      Maximum allowed float.
 * @param int   $decimals Maximum decimal precision.
 * @return string
 */
function langblock_format_float( $value, float $default, float $min, float $max, int $decimals = 2 ): string {
	$float_value = is_numeric( $value ) ? floatval( $value ) : $default;
	$clamped     = max( $min, min( $max, $float_value ) );
	$formatted   = number_format( $clamped, $decimals, '.', '' );

	if ( false !== strpos( $formatted, '.' ) ) {
		$formatted = rtrim( rtrim( $formatted, '0' ), '.' );
	}

	return '' !== $formatted ? $formatted : '0';
}

/**
 * Validates a string against a strict whitelist.
 *
 * @param mixed    $value   Raw value.
 * @param string[] $allowed Allowed string values.
 * @param string   $default Fallback value.
 * @return string
 */
function langblock_sanitize_enum( $value, array $allowed, string $default = '' ): string {
	if ( ! is_string( $value ) ) {
		return $default;
	}

	$trimmed = trim( $value );
	return in_array( $trimmed, $allowed, true ) ? $trimmed : $default;
}

/**
 * Strictly validates CSS color values for inline custom properties.
 *
 * Supports safe keywords, 3/6/4/8-digit hex, rgb/rgba, hsl/hsla, and recursive var(--token, fallback).
 *
 * @param mixed  $color    Raw color input.
 * @param string $fallback Fallback value when invalid or empty.
 * @return string
 */
function langblock_sanitize_css_color( $color, string $fallback = '' ): string {
	if ( ! is_string( $color ) ) {
		return $fallback;
	}

	$color = trim( $color );
	if ( '' === $color || preg_match( '/[;{}<>"\'\\\\]/', $color ) ) {
		return $fallback;
	}

	$keyword_map = array(
		'transparent'  => 'transparent',
		'currentcolor' => 'currentColor',
		'inherit'      => 'inherit',
	);
	$lower_color = strtolower( $color );
	if ( isset( $keyword_map[ $lower_color ] ) ) {
		return $keyword_map[ $lower_color ];
	}

	$valid_hex = sanitize_hex_color( $color );
	if ( is_string( $valid_hex ) && '' !== $valid_hex ) {
		return $valid_hex;
	}

	if ( preg_match( '/^#(?:[0-9a-fA-F]{4}|[0-9a-fA-F]{8})$/', $color ) ) {
		return $color;
	}

	if ( preg_match( '/^rgba?\(\s*\d{1,3}%?(?:\s*,\s*|\s+)\d{1,3}%?(?:\s*,\s*|\s+)\d{1,3}%?(?:\s*(?:,|\/)\s*(?:0|1|0?\.\d+|\d{1,3}%))?\s*\)$/i', $color ) ) {
		return $color;
	}

	if ( preg_match( '/^hsla?\(\s*-?\d+(?:\.\d+)?(?:deg|rad|grad|turn)?(?:\s*,\s*|\s+)\d{1,3}(?:\.\d+)?%(?:\s*,\s*|\s+)\d{1,3}(?:\.\d+)?%(?:\s*(?:,|\/)\s*(?:0|1|0?\.\d+|\d{1,3}%))?\s*\)$/i', $color ) ) {
		return $color;
	}

	if ( preg_match( '/^var\(\s*(--[a-zA-Z0-9_-]+)(?:\s*,\s*(.+))?\s*\)$/', $color, $matches ) ) {
		$property_name = $matches[1];
		if ( isset( $matches[2] ) && '' !== trim( $matches[2] ) ) {
			$validated_fallback = langblock_sanitize_css_color( trim( $matches[2] ), '' );
			if ( '' === $validated_fallback ) {
				return $fallback;
			}
			return 'var(' . $property_name . ', ' . $validated_fallback . ')';
		}
		return 'var(' . $property_name . ')';
	}

	return $fallback;
}

/**
 * Validates FSE font-family presets and safe unquoted system font stacks.
 *
 * @param mixed $value Raw font-family value.
 * @return string
 */
function langblock_sanitize_font_family( $value ): string {
	if ( ! is_string( $value ) ) {
		return '';
	}

	$trimmed = trim( $value );
	if ( '' === $trimmed ) {
		return '';
	}

	if ( 'inherit' === strtolower( $trimmed ) ) {
		return 'inherit';
	}

	if ( preg_match( '/^var\(\s*(--wp--preset--font-family--[a-zA-Z0-9_-]+)\s*\)$/', $trimmed, $matches ) ) {
		return 'var(' . $matches[1] . ')';
	}

	$unquoted = str_replace( array( '"', "'" ), '', $trimmed );
	$unquoted = preg_replace( '/\s+/', ' ', trim( (string) $unquoted ) );

	if ( is_string( $unquoted ) && '' !== $unquoted && preg_match( '/^[a-zA-Z0-9\s,\-_]+$/', $unquoted ) ) {
		return $unquoted;
	}

	return '';
}

/**
 * Validates FSE font-size presets or positive CSS font sizes (px, rem, em, %).
 *
 * @param mixed $value Raw font-size value.
 * @return string
 */
function langblock_sanitize_font_size( $value ): string {
	if ( is_int( $value ) || is_float( $value ) ) {
		return $value > 0 ? langblock_format_float( $value, 15, 1, 200, 2 ) . 'px' : '';
	}

	if ( ! is_string( $value ) ) {
		return '';
	}

	$trimmed = trim( $value );
	if ( '' === $trimmed ) {
		return '';
	}

	if ( preg_match( '/^var\(\s*(--wp--preset--font-size--[a-zA-Z0-9_-]+)\s*\)$/', $trimmed, $matches ) ) {
		return 'var(' . $matches[1] . ')';
	}

	if ( preg_match( '/^\d+(?:\.\d+)?$/', $trimmed ) ) {
		return floatval( $trimmed ) > 0 ? $trimmed . 'px' : '';
	}

	if ( preg_match( '/^(\d+(?:\.\d+)?)(px|rem|em|%)$/', $trimmed, $matches ) ) {
		return floatval( $matches[1] ) > 0 ? $matches[1] . $matches[2] : '';
	}

	return '';
}

/**
 * Validates CSS line-height values.
 *
 * @param mixed $value Raw line-height value.
 * @return string
 */
function langblock_sanitize_line_height( $value ): string {
	if ( ! is_string( $value ) && ! is_numeric( $value ) ) {
		return '';
	}

	$trimmed = trim( (string) $value );
	if ( '' === $trimmed ) {
		return '';
	}

	if ( 'normal' === strtolower( $trimmed ) ) {
		return 'normal';
	}

	if ( preg_match( '/^(\d+(?:\.\d+)?)(px|rem|em|%)?$/', $trimmed, $matches ) ) {
		return floatval( $matches[1] ) > 0 ? $trimmed : '';
	}

	return '';
}

/**
 * Validates CSS letter-spacing values (normal, 0, px, rem, em).
 *
 * @param mixed $value Raw letter-spacing value.
 * @return string
 */
function langblock_sanitize_letter_spacing( $value ): string {
	if ( ! is_string( $value ) && ! is_numeric( $value ) ) {
		return '';
	}

	$trimmed = trim( (string) $value );
	if ( '' === $trimmed ) {
		return '';
	}

	if ( 'normal' === strtolower( $trimmed ) ) {
		return 'normal';
	}

	if ( '0' === $trimmed || '0px' === $trimmed ) {
		return '0px';
	}

	if ( preg_match( '/^-?\d+(?:\.\d+)?(?:px|rem|em)$/', $trimmed ) ) {
		return $trimmed;
	}

	return '';
}

/**
 * Builds responsive container width context (Auto Fit vs Custom % across D / T / M).
 *
 * Notice: For header & navigation placement, widthMode defaults to 'auto' (shrink-wrap),
 * while 'full' or 'custom' uses the unified D/T/M percentage container system.
 *
 * @param array<string, mixed> $attributes Block attributes.
 * @param int                  $min        Minimum percentage allowed.
 * @return array{mode: string, has_custom: bool, class: string, vars: array<string, string>}
 */
function langblock_build_width_context( array $attributes, int $min = 10 ): array {
	$mode = langblock_sanitize_enum(
		$attributes['widthMode'] ?? 'auto',
		array( 'auto', 'full', 'custom' ),
		'auto'
	);

	if ( 'auto' === $mode ) {
		return array(
			'mode'       => 'auto',
			'has_custom' => false,
			'class'      => 'lb-width-auto',
			'vars'       => array(),
		);
	}

	if ( 'full' === $mode ) {
		return array(
			'mode'       => 'full',
			'has_custom' => false,
			'class'      => 'lb-width-full',
			'vars'       => array(),
		);
	}

	$w_desktop = langblock_clamp_int( $attributes['widthDesktop'] ?? 100, 100, $min, 100 );
	$w_tablet  = langblock_clamp_int( $attributes['widthTablet'] ?? 100, 100, $min, 100 );
	$w_mobile  = langblock_clamp_int( $attributes['widthMobile'] ?? 100, 100, $min, 100 );

	return array(
		'mode'       => 'custom',
		'has_custom' => true,
		'class'      => 'lb-has-custom-width',
		'vars'       => array(
			'--lb-width-d' => $w_desktop . '%',
			'--lb-width-t' => $w_tablet . '%',
			'--lb-width-m' => $w_mobile . '%',
		),
	);
}