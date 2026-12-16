<?php
/**
 * Local SVG flag resolver, Polylang locale/slug mapper, and accessible flag HTML renderer.
 *
 * @package LangBlock
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Returns the canonical list of bundled local SVG flag codes.
 *
 * @return string[]
 */
function langblock_get_supported_flag_codes(): array {
	return array(
		'tr', 'us', 'gb', 'de', 'fr', 'es', 'it', 'pt', 'br', 'nl',
		'be', 'at', 'ch', 'ru', 'ua', 'pl', 'cz', 'sk', 'hu', 'ro',
		'bg', 'gr', 'hr', 'rs', 'si', 'ba', 'al', 'mk', 'ee', 'lv',
		'lt', 'se', 'no', 'dk', 'fi', 'is', 'ie', 'ca', 'au', 'mx',
		'ar', 'sa', 'ae', 'eg', 'il', 'ir', 'az', 'ge', 'kz', 'uz',
		'cn', 'tw', 'jp', 'kr', 'in', 'id', 'my', 'th', 'vn', 'ph',
		'za', 'eu',
	);
}

/**
 * Sanitizes a 2-letter flag code and verifies the local SVG asset exists.
 *
 * @param mixed $raw_code Raw flag code.
 * @return string Validated 2-letter code or empty string.
 */
function langblock_sanitize_flag_code( $raw_code ): string {
	if ( ! is_string( $raw_code ) ) {
		return '';
	}

	$code = strtolower( trim( $raw_code ) );
	if ( '' === $code || 'none' === $code ) {
		return '';
	}

	$aliases = array(
		'uk'      => 'gb',
		'en'      => 'gb',
		'england' => 'gb',
		'usa'     => 'us',
	);
	if ( isset( $aliases[ $code ] ) ) {
		$code = $aliases[ $code ];
	}

	if ( ! in_array( $code, langblock_get_supported_flag_codes(), true ) ) {
		return '';
	}

	if ( ! file_exists( LANGBLOCK_PATH . 'assets/flags/4x3/' . $code . '.svg' ) ) {
		return '';
	}

	return $code;
}

/**
 * Parses user-defined flag overrides string (e.g. "en:us, ar:ae") into a slug => flag_code map.
 *
 * @param mixed $raw_overrides Raw comma/space-separated override pairs.
 * @return array<string, string>
 */
function langblock_parse_flag_overrides( $raw_overrides ): array {
	if ( ! is_string( $raw_overrides ) || '' === trim( $raw_overrides ) ) {
		return array();
	}

	$map   = array();
	$pairs = preg_split( '/[,;\n]+/', $raw_overrides );
	if ( ! is_array( $pairs ) ) {
		return array();
	}

	foreach ( $pairs as $pair ) {
		$parts = preg_split( '/[:=]/', trim( $pair ), 2 );
		if ( ! is_array( $parts ) || 2 !== count( $parts ) ) {
			continue;
		}
		$lang_key  = sanitize_key( trim( $parts[0] ) );
		$flag_code = langblock_sanitize_flag_code( $parts[1] );
		if ( '' !== $lang_key && '' !== $flag_code ) {
			$map[ $lang_key ] = $flag_code;
		}
	}

	return $map;
}

/**
 * Resolves the best matching local SVG flag code from a language slug, WP locale, and optional Polylang flag code.
 *
 * @param string               $slug         Language slug (e.g. 'tr', 'en').
 * @param string               $locale       WordPress locale (e.g. 'tr_TR', 'en_US', 'en_GB').
 * @param string               $pll_flag     Polylang raw flag_code if available.
 * @param string               $english_flag English flag preference ('auto', 'us', 'gb').
 * @param array<string,string> $overrides    Explicit slug => flag_code overrides.
 * @return string
 */
function langblock_resolve_flag_code(
	string $slug,
	string $locale = '',
	string $pll_flag = '',
	string $english_flag = 'auto',
	array $overrides = array()
): string {
	$clean_slug = strtolower( trim( $slug ) );

	// 1. Explicit slug override from block inspector.
	if ( '' !== $clean_slug && isset( $overrides[ $clean_slug ] ) ) {
		return $overrides[ $clean_slug ];
	}

	// 2. Dedicated English flag preference ('us' or 'gb').
	$is_english = ( 'en' === $clean_slug || 0 === strpos( strtolower( $locale ), 'en_' ) );
	if ( $is_english && in_array( $english_flag, array( 'us', 'gb' ), true ) ) {
		$en_code = langblock_sanitize_flag_code( $english_flag );
		if ( '' !== $en_code ) {
			return $en_code;
		}
	}

	// 3. Polylang's configured flag_code (if it maps to our local SVG bundle).
	if ( '' !== $pll_flag ) {
		$from_pll = langblock_sanitize_flag_code( $pll_flag );
		if ( '' !== $from_pll ) {
			return $from_pll;
		}
	}

	// 4. Locale region part (e.g. 'en_US' -> 'us', 'pt_BR' -> 'br', 'de_AT' -> 'at').
	if ( '' !== $locale && preg_match( '/^[a-z]{2,3}[_-]([A-Za-z]{2})\b/', $locale, $matches ) ) {
		$region_code = langblock_sanitize_flag_code( $matches[1] );
		if ( '' !== $region_code ) {
			return $region_code;
		}
	}

	// 5. Language slug to primary country code map.
	$slug_map = array(
		'tr' => 'tr',
		'en' => 'us' === $english_flag ? 'us' : 'gb',
		'de' => 'de',
		'fr' => 'fr',
		'es' => 'es',
		'it' => 'it',
		'pt' => 'pt',
		'nl' => 'nl',
		'ru' => 'ru',
		'uk' => 'ua',
		'ua' => 'ua',
		'pl' => 'pl',
		'cs' => 'cz',
		'sk' => 'sk',
		'hu' => 'hu',
		'ro' => 'ro',
		'bg' => 'bg',
		'el' => 'gr',
		'hr' => 'hr',
		'sr' => 'rs',
		'sl' => 'si',
		'bs' => 'ba',
		'sq' => 'al',
		'mk' => 'mk',
		'et' => 'ee',
		'lv' => 'lv',
		'lt' => 'lt',
		'sv' => 'se',
		'nb' => 'no',
		'nn' => 'no',
		'no' => 'no',
		'da' => 'dk',
		'fi' => 'fi',
		'is' => 'is',
		'ga' => 'ie',
		'ar' => 'sa',
		'he' => 'il',
		'iw' => 'il',
		'fa' => 'ir',
		'az' => 'az',
		'ka' => 'ge',
		'kk' => 'kz',
		'uz' => 'uz',
		'zh' => 'cn',
		'ja' => 'jp',
		'ko' => 'kr',
		'hi' => 'in',
		'id' => 'id',
		'ms' => 'my',
		'th' => 'th',
		'vi' => 'vn',
		'tl' => 'ph',
	);

	if ( isset( $slug_map[ $clean_slug ] ) ) {
		return langblock_sanitize_flag_code( $slug_map[ $clean_slug ] );
	}

	return langblock_sanitize_flag_code( $clean_slug );
}

/**
 * Returns the local plugin URL for a validated SVG flag code and aspect ratio.
 *
 * @param string $flag_code Validated 2-letter flag code.
 * @param string $shape     Flag shape ('rect', 'rounded', 'circle', 'square').
 * @return string
 */
function langblock_get_flag_svg_url( string $flag_code, string $shape = 'rect' ): string {
	$clean_code = langblock_sanitize_flag_code( $flag_code );
	if ( '' === $clean_code ) {
		return '';
	}

	$ratio    = in_array( $shape, array( 'circle', 'square' ), true ) ? '1x1' : '4x3';
	$rel_path = 'assets/flags/' . $ratio . '/' . $clean_code . '.svg';

	if ( ! file_exists( LANGBLOCK_PATH . $rel_path ) ) {
		$rel_path = 'assets/flags/4x3/' . $clean_code . '.svg';
	}

	return LANGBLOCK_URL . $rel_path;
}

/**
 * Renders decorative flag HTML (custom Media Library image or bundled local SVG) with aria-hidden="true".
 *
 * @param array<string, mixed> $item       Normalized language item.
 * @param string               $flag_shape Flag shape ('rect', 'rounded', 'circle', 'square').
 * @param int                  $flag_size  Flag width in pixels.
 * @return string
 */
function langblock_render_flag_html( array $item, string $flag_shape = 'rect', int $flag_size = 20 ): string {
	$is_square = in_array( $flag_shape, array( 'circle', 'square' ), true );
	$width     = max( 12, min( 48, $flag_size ) );
	$height    = $is_square ? $width : (int) round( $width * 0.75 );

	if ( ! empty( $item['customFlagId'] ) ) {
		$att_id = absint( $item['customFlagId'] );
		if ( $att_id > 0 && wp_attachment_is_image( $att_id ) ) {
			$img_html = wp_get_attachment_image(
				$att_id,
				'thumbnail',
				false,
				array(
					'class'    => 'lb-switcher__flag-img',
					'alt'      => '',
					'decoding' => 'async',
				)
			);
			if ( '' !== $img_html ) {
				return '<span class="lb-switcher__flag" aria-hidden="true">' . $img_html . '</span>';
			}
		}
	}

	$flag_code = isset( $item['flagCode'] ) && is_string( $item['flagCode'] ) ? $item['flagCode'] : '';
	$svg_url   = langblock_get_flag_svg_url( $flag_code, $flag_shape );

	if ( '' === $svg_url ) {
		return '';
	}

	return sprintf(
		'<span class="lb-switcher__flag" aria-hidden="true"><img src="%1$s" alt="" class="lb-switcher__flag-img" width="%2$d" height="%3$d" decoding="async" /></span>',
		esc_url( $svg_url ),
		$width,
		$height
	);
}