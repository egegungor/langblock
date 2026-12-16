<?php
/**
 * Plugin Name:       LangBlock
 * Plugin URI:        [https://github.com/egegungor/langblock](https://github.com/egegungor/langblock)
 * Description:       Lightweight, FSE-native visual language switcher block with dropdown, button & inline list modes, WP Font Library typography, local SVG flags, and optional Polylang integration.
 * Version:           1.0.0
 * Requires at least: 6.5
 * Requires PHP:      7.4
 * Author:            Ege Güngör
 * Author URI:        [https://github.com/egegungor](https://github.com/egegungor)
 * License:           GPL-2.0-or-later
 * License URI:       [https://www.gnu.org/licenses/gpl-2.0.html](https://www.gnu.org/licenses/gpl-2.0.html)
 * Text Domain:       langblock
 *
 * @package LangBlock
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

define( 'LANGBLOCK_VERSION', '1.0.0' );
define( 'LANGBLOCK_FILE', __FILE__ );
define( 'LANGBLOCK_PATH', plugin_dir_path( __FILE__ ) );
define( 'LANGBLOCK_URL', plugin_dir_url( __FILE__ ) );

require_once LANGBLOCK_PATH . 'includes/sanitize.php';
require_once LANGBLOCK_PATH . 'includes/flags.php';
require_once LANGBLOCK_PATH . 'includes/polylang-bridge.php';
require_once LANGBLOCK_PATH . 'includes/block-registry.php';