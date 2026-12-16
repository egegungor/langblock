const defaultConfig = require( '@wordpress/scripts/config/webpack.config' );
const path = require( 'path' );
const fs = require( 'fs' );

const CANDIDATE_ENTRIES = {
	'blocks/switcher/index': 'src/blocks/switcher/index.js',
	'blocks/switcher/view': 'src/blocks/switcher/view.js',
};

const activeEntries = {};

Object.entries( CANDIDATE_ENTRIES ).forEach( ( [ outputName, relPath ] ) => {
	const fullPath = path.resolve( process.cwd(), relPath );
	if ( fs.existsSync( fullPath ) && fs.statSync( fullPath ).size > 0 ) {
		activeEntries[ outputName ] = fullPath;
	}
} );

module.exports = {
	...defaultConfig,
	entry: activeEntries,
};