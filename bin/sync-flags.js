/**
 * Copies curated MIT-licensed SVG flags (4x3 and 1x1) from `flag-icons`
 * into `assets/flags/` so the plugin ships with zero external CDN requests.
 */
const fs = require( 'fs' );
const path = require( 'path' );

const FLAG_CODES = [
	'tr', 'us', 'gb', 'de', 'fr', 'es', 'it', 'pt', 'br', 'nl',
	'be', 'at', 'ch', 'ru', 'ua', 'pl', 'cz', 'sk', 'hu', 'ro',
	'bg', 'gr', 'hr', 'rs', 'si', 'ba', 'al', 'mk', 'ee', 'lv',
	'lt', 'se', 'no', 'dk', 'fi', 'is', 'ie', 'ca', 'au', 'mx',
	'ar', 'sa', 'ae', 'eg', 'il', 'ir', 'az', 'ge', 'kz', 'uz',
	'cn', 'tw', 'jp', 'kr', 'in', 'id', 'my', 'th', 'vn', 'ph',
	'za', 'eu',
];

const RATIOS = [ '4x3', '1x1' ];
const pkgRoot = path.resolve( __dirname, '..' );
const sourceBase = path.join( pkgRoot, 'node_modules', 'flag-icons', 'flags' );
const destBase = path.join( pkgRoot, 'assets', 'flags' );

if ( ! fs.existsSync( sourceBase ) ) {
	// Skip silently if devDependencies are not installed yet.
	process.exit( 0 );
}

let copiedCount = 0;

RATIOS.forEach( ( ratio ) => {
	const outDir = path.join( destBase, ratio );
	fs.mkdirSync( outDir, { recursive: true } );

	FLAG_CODES.forEach( ( code ) => {
		const srcFile = path.join( sourceBase, ratio, `${ code }.svg` );
		const destFile = path.join( outDir, `${ code }.svg` );

		if ( fs.existsSync( srcFile ) ) {
			fs.copyFileSync( srcFile, destFile );
			copiedCount += 1;
		}
	} );
} );

// eslint-disable-next-line no-console
console.log( `[LangBlock] Synced ${ copiedCount } local SVG flag assets.` );