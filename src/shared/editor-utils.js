import { __ } from '@wordpress/i18n';
import { useMemo } from '@wordpress/element';
import { useSelect, useRegistry } from '@wordpress/data';

/**
 * Two-way syncs responsive controls with Gutenberg's Desktop / Tablet / Mobile preview switcher.
 */
export function usePreviewDevice() {
	const registry = useRegistry();

	const activeDevice = useSelect( ( select ) => {
		let device = 'Desktop';
		const editorStore = select( 'core/editor' );

		if ( editorStore && typeof editorStore.getDeviceType === 'function' ) {
			device = editorStore.getDeviceType() || 'Desktop';
		} else {
			const editPost = select( 'core/edit-post' );
			const editSite = select( 'core/edit-site' );
			if (
				editPost &&
				typeof editPost.__experimentalGetPreviewDeviceType ===
					'function'
			) {
				device =
					editPost.__experimentalGetPreviewDeviceType() || 'Desktop';
			} else if (
				editSite &&
				typeof editSite.__experimentalGetPreviewDeviceType ===
					'function'
			) {
				device =
					editSite.__experimentalGetPreviewDeviceType() || 'Desktop';
			}
		}

		return [ 'Desktop', 'Tablet', 'Mobile' ].includes( device )
			? device
			: 'Desktop';
	}, [] );

	const setPreviewDevice = ( nextDevice ) => {
		const editorDispatch = registry.dispatch( 'core/editor' );
		if (
			editorDispatch &&
			typeof editorDispatch.setDeviceType === 'function'
		) {
			editorDispatch.setDeviceType( nextDevice );
			return;
		}
		const editPostDispatch = registry.dispatch( 'core/edit-post' );
		if (
			editPostDispatch &&
			typeof editPostDispatch.__experimentalSetPreviewDeviceType ===
				'function'
		) {
			editPostDispatch.__experimentalSetPreviewDeviceType( nextDevice );
			return;
		}
		const editSiteDispatch = registry.dispatch( 'core/edit-site' );
		if (
			editSiteDispatch &&
			typeof editSiteDispatch.__experimentalSetPreviewDeviceType ===
				'function'
		) {
			editSiteDispatch.__experimentalSetPreviewDeviceType( nextDevice );
		}
	};

	return {
		activeDevice,
		deviceLower: activeDevice.toLowerCase(),
		setPreviewDevice,
	};
}

export function isTransparentColor( colorValue ) {
	if ( ! colorValue ) {
		return true;
	}
	const normalized = String( colorValue ).trim().toLowerCase();
	return (
		normalized === 'transparent' ||
		normalized === 'rgba(0, 0, 0, 0)' ||
		normalized === 'rgba(0,0,0,0)' ||
		/^#[0-9a-f]{6}00$/.test( normalized )
	);
}

/**
 * Reads multi-origin FSE color palettes (Theme, Custom, Default).
 */
export function useEditorColorPalettes() {
	const settings = useSelect(
		( select ) => select( 'core/block-editor' )?.getSettings?.() || {},
		[]
	);

	return useMemo( () => {
		const rawPalette =
			settings?.color?.palette ||
			settings?.__experimentalFeatures?.color?.palette ||
			{};

		const normalizeList = ( list ) => {
			if ( ! Array.isArray( list ) ) {
				return [];
			}
			return list
				.filter(
					( item ) =>
						item &&
						typeof item.color === 'string' &&
						item.color.trim() !== ''
				)
				.map( ( item ) => ( {
					name: item.name || item.slug || item.color,
					color: item.color,
				} ) );
		};

		const themeOrigins = normalizeList( rawPalette.theme );
		const customOrigins = normalizeList( rawPalette.custom );
		const defaultOrigins = normalizeList( rawPalette.default );
		const legacyColors = normalizeList( settings?.colors );

		const themePalette =
			themeOrigins.length > 0 ? themeOrigins : legacyColors;
		const known = new Set(
			[ ...themePalette, ...customOrigins ].map( ( c ) =>
				c.color.toLowerCase()
			)
		);
		const extraLegacy = legacyColors.filter(
			( c ) => ! known.has( c.color.toLowerCase() )
		);
		const customPalette = [ ...customOrigins, ...extraLegacy ];

		const essentials = [
			{ name: __( 'Transparent', 'langblock' ), color: 'transparent' },
			{ name: __( 'White', 'langblock' ), color: '#FFFFFF' },
			{ name: __( 'Light Gray', 'langblock' ), color: '#E5E7EB' },
			{ name: __( 'Medium Gray', 'langblock' ), color: '#9CA3AF' },
			{ name: __( 'Dark Gray', 'langblock' ), color: '#374151' },
			{ name: __( 'Near Black', 'langblock' ), color: '#111827' },
		];

		const seenDefaults = new Set(
			essentials.map( ( c ) => c.color.toLowerCase() )
		);
		const mergedDefaults = [ ...essentials ];
		defaultOrigins.forEach( ( item ) => {
			const lower = item.color.toLowerCase();
			if ( ! seenDefaults.has( lower ) ) {
				seenDefaults.add( lower );
				mergedDefaults.push( item );
			}
		} );

		const groups = [];
		if ( themePalette.length > 0 ) {
			groups.push( {
				name: __( 'Theme', 'langblock' ),
				colors: themePalette,
			} );
		}
		if ( customPalette.length > 0 ) {
			groups.push( {
				name: __( 'Custom', 'langblock' ),
				colors: customPalette,
			} );
		}
		groups.push( {
			name: __( 'Default', 'langblock' ),
			colors: mergedDefaults,
		} );

		return groups;
	}, [ settings ] );
}

/**
 * Reads active theme.json & WordPress Font Library font families (zero external CDN requests).
 */
export function useEditorFontFamilies() {
	const settings = useSelect(
		( select ) => select( 'core/block-editor' )?.getSettings?.() || {},
		[]
	);

	return useMemo( () => {
		const rawFonts =
			settings?.typography?.fontFamilies ||
			settings?.__experimentalFeatures?.typography?.fontFamilies ||
			{};

		const options = [
			{
				label: __(
					'Inherit from Header / Theme',
					'langblock'
				),
				value: '',
			},
		];

		const seenSlugs = new Set();
		const pushList = ( list, groupPrefix = '' ) => {
			if ( ! Array.isArray( list ) ) {
				return;
			}
			list.forEach( ( item ) => {
				if ( ! item || ! item.slug ) {
					return;
				}
				const slug = String( item.slug ).trim();
				if ( ! slug || seenSlugs.has( slug ) ) {
					return;
				}
				seenSlugs.add( slug );
				const token = `var(--wp--preset--font-family--${ slug })`;
				const title = item.name || slug;
				options.push( {
					label: groupPrefix ? `${ title } (${ groupPrefix })` : title,
					value: token,
				} );
			} );
		};

		if ( Array.isArray( rawFonts ) ) {
			pushList( rawFonts );
		} else {
			pushList( rawFonts.theme, __( 'Theme', 'langblock' ) );
			pushList( rawFonts.custom, __( 'Font Library', 'langblock' ) );
			pushList( rawFonts.default, __( 'System', 'langblock' ) );
		}

		return options;
	}, [ settings ] );
}

/**
 * Builds container width class and CSS variables for Auto Fit, Full (100%), and Custom % (D/T/M).
 */
export function buildWidthVars( attributes, min = 10 ) {
	const mode = attributes.widthMode || 'auto';

	if ( mode === 'auto' ) {
		return {
			widthClass: 'lb-width-auto',
			widthVars: {},
		};
	}

	if ( mode === 'full' ) {
		return {
			widthClass: 'lb-width-full',
			widthVars: {},
		};
	}

	const clamp = ( val ) =>
		Math.max( min, Math.min( 100, Number( val ?? 100 ) || 100 ) );
	const wD = clamp( attributes.widthDesktop );
	const wT = clamp( attributes.widthTablet );
	const wM = clamp( attributes.widthMobile );

	return {
		widthClass: 'lb-has-custom-width',
		widthVars: {
			'--lb-width-d': `${ wD }%`,
			'--lb-width-t': `${ wT }%`,
			'--lb-width-m': `${ wM }%`,
		},
	};
}