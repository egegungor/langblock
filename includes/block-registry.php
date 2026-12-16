<?php
/**
 * Block registration, conditional dropdown script registration, and core/navigation integration.
 *
 * @package LangBlock
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Allows `langblock/switcher` to be inserted directly inside `core/navigation` blocks
 * while remaining usable standalone inside any Header, Row, Group, or Template Part.
 *
 * @param array<string, mixed> $metadata Block metadata array.
 * @return array<string, mixed>
 */
function langblock_allow_inside_navigation( array $metadata ): array {
	if ( isset( $metadata['name'] ) && 'core/navigation' === $metadata['name'] ) {
		if ( isset( $metadata['allowedBlocks'] ) && is_array( $metadata['allowedBlocks'] ) ) {
			if ( ! in_array( 'langblock/switcher', $metadata['allowedBlocks'], true ) ) {
				$metadata['allowedBlocks'][] = 'langblock/switcher';
			}
		}
	}

	return $metadata;
}
add_filter( 'block_type_metadata', 'langblock_allow_inside_navigation', 10, 1 );

/**
 * Registers the conditional frontend dropdown view script and the LangBlock Switcher block.
 */
function langblock_register_blocks(): void {
	$block_dir = LANGBLOCK_PATH . 'build/blocks/switcher';
	$block_url = LANGBLOCK_URL . 'build/blocks/switcher';

	// Conditional view script: enqueued ONLY when Dropdown mode is active on at least one device.
	$view_js_path = $block_dir . '/view.js';
	if ( file_exists( $view_js_path ) ) {
		$view_asset_path = $block_dir . '/view.asset.php';
		$view_asset      = file_exists( $view_asset_path )
			? require $view_asset_path
			: array(
				'dependencies' => array(),
				'version'      => LANGBLOCK_VERSION,
			);

		wp_register_script(
			'langblock-switcher-view',
			$block_url . '/view.js',
			$view_asset['dependencies'],
			$view_asset['version'],
			true
		);
	}

	if ( file_exists( $block_dir . '/block.json' ) ) {
		register_block_type( $block_dir );
	}
}
add_action( 'init', 'langblock_register_blocks' );

/**
 * Passes the local SVG flags base URL instantaneously to the Block Editor script.
 */
function langblock_enqueue_editor_config(): void {
	$handle = 'langblock-switcher-editor-script';
	if ( wp_script_is( $handle, 'registered' ) ) {
		wp_add_inline_script(
			$handle,
			'window.langblockEditorConfig = ' . wp_json_encode(
				array(
					'flagsBaseUrl'   => LANGBLOCK_URL . 'assets/flags/',
					'polylangActive' => langblock_is_polylang_active(),
				)
			) . ';',
			'before'
		);
	}
}
add_action( 'enqueue_block_editor_assets', 'langblock_enqueue_editor_config' );