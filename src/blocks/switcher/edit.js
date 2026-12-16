import { __, sprintf } from '@wordpress/i18n';
import { useState, useEffect, useMemo } from '@wordpress/element';
import apiFetch from '@wordpress/api-fetch';
import {
	useBlockProps,
	InspectorControls,
	BlockControls,
	MediaUpload,
	MediaUploadCheck,
} from '@wordpress/block-editor';
import {
	PanelBody,
	SelectControl,
	ToggleControl,
	RangeControl,
	TextControl,
	Button,
	Notice,
	ToolbarGroup,
	ToolbarButton,
} from '@wordpress/components';
import { LANGBLOCK_ICONS } from '../../shared/icons';
import { getLocalFlagUrl } from '../../shared/flags-data';
import {
	usePreviewDevice,
	useEditorColorPalettes,
	useEditorFontFamilies,
	buildWidthVars,
} from '../../shared/editor-utils';
import {
	ResponsiveLabel,
	ContainerWidthControl,
	StateTabs,
	ThemeColorControl,
	FlagPickerControl,
} from '../../shared/components';

const BUTTON_SHADOWS = {
	none: 'none',
	sm: '0 1px 3px rgba(15, 23, 42, 0.08)',
	md: '0 4px 12px rgba(15, 23, 42, 0.12)',
	lg: '0 10px 24px rgba(15, 23, 42, 0.16)',
};

const DROPDOWN_SHADOWS = {
	none: 'none',
	sm: '0 4px 12px rgba(15, 23, 42, 0.08)',
	md: '0 10px 28px -4px rgba(15, 23, 42, 0.14)',
	lg: '0 18px 40px -6px rgba(15, 23, 42, 0.20)',
	xl: '0 24px 54px -10px rgba(15, 23, 42, 0.26)',
};

const MODE_OPTIONS = [
	{
		label: __( 'Dropdown Menu', 'langblock' ),
		value: 'dropdown',
	},
	{
		label: __( 'Single Button (Target Language)', 'langblock' ),
		value: 'button',
	},
	{
		label: __( 'Inline List (Side by Side)', 'langblock' ),
		value: 'inline',
	},
];

const ALIGN_OPTIONS = [
	{ label: __( 'Left', 'langblock' ), value: 'left' },
	{ label: __( 'Center', 'langblock' ), value: 'center' },
	{ label: __( 'Right', 'langblock' ), value: 'right' },
];

const WEIGHT_OPTIONS = [
	{ label: __( 'Inherit from Header / Theme', 'langblock' ), value: '' },
	{ label: '300 (Light)', value: '300' },
	{ label: '400 (Regular)', value: '400' },
	{ label: '500 (Medium)', value: '500' },
	{ label: '600 (Semi-Bold)', value: '600' },
	{ label: '700 (Bold)', value: '700' },
	{ label: '800 (Extra-Bold)', value: '800' },
];

function parseOverridesEditor( raw ) {
	if ( ! raw || typeof raw !== 'string' ) {
		return {};
	}
	const map = {};
	raw.split( /[,;\n]+/ ).forEach( ( pair ) => {
		const parts = pair.trim().split( /[:=]/ );
		if ( parts.length === 2 ) {
			const k = parts[ 0 ].trim().toLowerCase();
			const v = parts[ 1 ].trim().toLowerCase();
			if ( k && v ) {
				map[ k ] = v;
			}
		}
	} );
	return map;
}

export default function Edit( { attributes, setAttributes } ) {
	const {
		sourceMode,
		items,
		hideCurrent,
		pllHideUntranslated,
		pllForceHome,
		pllHideEmpty,
		englishFlag,
		flagOverrides,
		modeDesktop,
		modeTablet,
		modeMobile,
		alignDesktop,
		alignTablet,
		alignMobile,
		labelFormat,
		showFlag,
		flagPosition,
		flagShape,
		flagSize,
		itemGap,
		showGlobeFallback,
		dropdownOpenOnHover,
		showChevron,
		chevronSize,
		chevronStrokeWidth,
		dropdownAlign,
		dropdownOffset,
		dropdownMinWidth,
		inlineGap,
		inlineSeparator,
		inlineSeparatorColor,
		fontFamily,
		fontSize,
		fontWeight,
		fontStyle,
		lineHeight,
		letterSpacing,
		textTransform,
		dropdownFontSize,
		dropdownFontWeight,
		btnPaddingY,
		btnPaddingX,
		btnBorderWidth,
		btnBorderRadius,
		btnShadow,
		btnTextColor,
		btnBgColor,
		btnBorderColor,
		btnHoverTextColor,
		btnHoverBgColor,
		btnHoverBorderColor,
		inlineActiveTextColor,
		inlineActiveBgColor,
		inlineActiveBorderColor,
		dropdownPadding,
		dropdownItemPaddingY,
		dropdownItemPaddingX,
		dropdownItemGap,
		dropdownBorderWidth,
		dropdownBorderRadius,
		dropdownItemRadius,
		dropdownShadow,
		dropdownBgColor,
		dropdownBorderColor,
		dropdownTextColor,
		dropdownHoverTextColor,
		dropdownHoverBgColor,
		dropdownActiveTextColor,
		dropdownActiveBgColor,
		ariaLabel,
	} = attributes;

	const { activeDevice, deviceLower, setPreviewDevice } = usePreviewDevice();
	const colorPalettes = useEditorColorPalettes();
	const fontFamilies = useEditorFontFamilies();
	const { widthClass, widthVars } = buildWidthVars( attributes, 10 );

	const initialConfig =
		( typeof window !== 'undefined' && window.langblockEditorConfig ) || {};

	const [ pllContext, setPllContext ] = useState( {
		loaded: false,
		polylangActive: Boolean( initialConfig.polylangActive ),
		flagsBaseUrl: initialConfig.flagsBaseUrl || '',
		languages: [],
	} );

	const [ previewDropdownOpen, setPreviewDropdownOpen ] = useState( false );
	const [ btnStateTab, setBtnStateTab ] = useState( 'normal' );
	const [ ddStateTab, setDdStateTab ] = useState( 'normal' );

	useEffect( () => {
		let isMounted = true;
		apiFetch( { path: '/langblock/v1/context' } )
			.then( ( res ) => {
				if ( isMounted && res && typeof res === 'object' ) {
					setPllContext( {
						loaded: true,
						polylangActive: Boolean( res.polylangActive ),
						flagsBaseUrl:
							res.flagsBaseUrl ||
							initialConfig.flagsBaseUrl ||
							'',
						languages: Array.isArray( res.languages )
							? res.languages
							: [],
					} );
				}
			} )
			.catch( () => {
				if ( isMounted ) {
					setPllContext( ( prev ) => ( { ...prev, loaded: true } ) );
				}
			} );

		return () => {
			isMounted = false;
		};
	}, [ initialConfig.flagsBaseUrl ] );

	const safeManualItems = useMemo( () => {
		if ( ! Array.isArray( items ) ) {
			return [];
		}
		return items.map( ( it, idx ) => ( {
			code: it?.code ?? '',
			label: it?.label ?? '',
			url: it?.url ?? '',
			flagCode: it?.flagCode ?? '',
			customFlagId: Number( it?.customFlagId ) || 0,
			customFlagUrl: it?.customFlagUrl ?? '',
			isCurrent: Boolean( it?.isCurrent ),
			openInNewTab: Boolean( it?.openInNewTab ),
			_idx: idx,
		} ) );
	}, [ items ] );

	const updateManualItem = ( index, patch ) => {
		const next = safeManualItems.map( ( item, idx ) => {
			const clean = { ...item };
			delete clean._idx;
			if ( idx === index ) {
				return { ...clean, ...patch };
			}
			if ( patch.isCurrent === true ) {
				return { ...clean, isCurrent: false };
			}
			return clean;
		} );
		setAttributes( { items: next } );
	};

	const addManualItem = () => {
		const clean = safeManualItems.map( ( { _idx, ...rest } ) => rest );
		clean.push( {
			code: 'DE',
			label: 'Deutsch',
			url: '/de/',
			flagCode: 'de',
			customFlagId: 0,
			customFlagUrl: '',
			isCurrent: clean.length === 0,
			openInNewTab: false,
		} );
		setAttributes( { items: clean } );
	};

	const removeManualItem = ( index ) => {
		if ( safeManualItems.length <= 1 ) {
			return;
		}
		const clean = safeManualItems
			.filter( ( _, idx ) => idx !== index )
			.map( ( { _idx, ...rest } ) => rest );
		setAttributes( { items: clean } );
	};

	const moveManualItem = ( index, direction ) => {
		const target = index + direction;
		if ( target < 0 || target >= safeManualItems.length ) {
			return;
		}
		const clean = safeManualItems.map( ( { _idx, ...rest } ) => rest );
		const temp = clean[ index ];
		clean[ index ] = clean[ target ];
		clean[ target ] = temp;
		setAttributes( { items: clean } );
	};

	// Resolve preview items (Polylang live context vs Manual items).
	const previewAllItems = useMemo( () => {
		if ( sourceMode === 'polylang' ) {
			const overridesMap = parseOverridesEditor( flagOverrides );
			const baseList =
				pllContext.languages.length > 0
					? pllContext.languages
					: [
							{
								slug: 'tr',
								code: 'TR',
								label: 'Türkçe',
								url: '#',
								flagCode: 'tr',
								isCurrent: true,
							},
							{
								slug: 'en',
								code: 'EN',
								label: 'English',
								url: '#',
								flagCode:
									englishFlag === 'gb' ? 'gb' : 'us',
								isCurrent: false,
							},
					  ];

			return baseList.map( ( lang ) => {
				const slug = String( lang.slug || lang.code || '' )
					.trim()
					.toLowerCase();
				let resolvedFlag = lang.flagCode || slug;
				if ( slug === 'en' && ( englishFlag === 'us' || englishFlag === 'gb' ) ) {
					resolvedFlag = englishFlag;
				}
				if ( slug && overridesMap[ slug ] ) {
					resolvedFlag = overridesMap[ slug ];
				}
				return {
					...lang,
					flagCode: resolvedFlag,
				};
			} );
		}

		return safeManualItems.filter(
			( it ) =>
				String( it.code ).trim() !== '' ||
				String( it.label ).trim() !== ''
		);
	}, [
		sourceMode,
		pllContext.languages,
		englishFlag,
		flagOverrides,
		safeManualItems,
	] );

	const { currentItem, dropdownItems, inlineItems, buttonTarget } =
		useMemo( () => {
			if ( previewAllItems.length === 0 ) {
				return {
					currentItem: null,
					dropdownItems: [],
					inlineItems: [],
					buttonTarget: null,
				};
			}

			let curr = null;
			const others = [];
			previewAllItems.forEach( ( it ) => {
				if ( ! curr && it.isCurrent ) {
					curr = it;
				} else {
					others.push( it );
				}
			} );

			if ( ! curr ) {
				curr = previewAllItems[ 0 ];
				others.splice( 0, others.length, ...previewAllItems.slice( 1 ) );
			}

			let btnTarget = null;
			if ( others.length > 0 ) {
				btnTarget = others[ 0 ];
			} else if (
				previewAllItems.length === 1 &&
				( ! previewAllItems[ 0 ].isCurrent || ! hideCurrent )
			) {
				btnTarget = previewAllItems[ 0 ];
			}

			return {
				currentItem: curr,
				dropdownItems: hideCurrent ? others : previewAllItems,
				inlineItems: hideCurrent ? others : previewAllItems,
				buttonTarget: btnTarget,
			};
		}, [ previewAllItems, hideCurrent ] );

	const activeMode = attributes[ `mode${ activeDevice }` ] || 'dropdown';
	const activeAlign = attributes[ `align${ activeDevice }` ] || 'right';

	const anyDropdown =
		modeDesktop === 'dropdown' ||
		modeTablet === 'dropdown' ||
		modeMobile === 'dropdown';
	const anyInline =
		modeDesktop === 'inline' ||
		modeTablet === 'inline' ||
		modeMobile === 'inline';

	const isSquareFlag = flagShape === 'circle' || flagShape === 'square';
	const normalizedFontSize =
		fontSize && /^\d+(\.\d+)?$/.test( fontSize.trim() )
			? `${ fontSize.trim() }px`
			: fontSize;
	const normalizedDdFontSize =
		dropdownFontSize && /^\d+(\.\d+)?$/.test( dropdownFontSize.trim() )
			? `${ dropdownFontSize.trim() }px`
			: dropdownFontSize;

	const styleVars = {
		...widthVars,
		'--lb-flag-w': `${ flagSize }px`,
		'--lb-flag-h': isSquareFlag
			? `${ flagSize }px`
			: `${ Math.round( flagSize * 0.75 ) }px`,
		'--lb-item-gap': `${ itemGap }px`,
		'--lb-chev-size': `${ chevronSize }px`,
		'--lb-inline-gap': `${ inlineGap }px`,
		'--lb-btn-py': `${ btnPaddingY }px`,
		'--lb-btn-px': `${ btnPaddingX }px`,
		'--lb-btn-bw': `${ btnBorderWidth }px`,
		'--lb-btn-radius': `${ btnBorderRadius }px`,
		'--lb-dd-offset': `${ dropdownOffset }px`,
		'--lb-dd-min-w': `${ dropdownMinWidth }px`,
		'--lb-dd-pad': `${ dropdownPadding }px`,
		'--lb-dd-item-py': `${ dropdownItemPaddingY }px`,
		'--lb-dd-item-px': `${ dropdownItemPaddingX }px`,
		'--lb-dd-item-gap': `${ dropdownItemGap }px`,
		'--lb-dd-bw': `${ dropdownBorderWidth }px`,
		'--lb-dd-radius': `${ dropdownBorderRadius }px`,
		'--lb-dd-item-radius': `${ dropdownItemRadius }px`,
		'--lb-dd-shadow': DROPDOWN_SHADOWS[ dropdownShadow ] || DROPDOWN_SHADOWS.md,
	};

	if ( btnShadow && btnShadow !== 'none' && BUTTON_SHADOWS[ btnShadow ] ) {
		styleVars[ '--lb-btn-shadow' ] = BUTTON_SHADOWS[ btnShadow ];
	}
	if ( fontFamily ) {
		styleVars[ '--lb-ff' ] = fontFamily;
	}
	if ( normalizedFontSize ) {
		styleVars[ '--lb-fs' ] = normalizedFontSize;
	}
	if ( fontWeight ) {
		styleVars[ '--lb-fw' ] = fontWeight;
	}
	if ( fontStyle ) {
		styleVars[ '--lb-fst' ] = fontStyle;
	}
	if ( lineHeight ) {
		styleVars[ '--lb-lh' ] = lineHeight;
	}
	if ( letterSpacing ) {
		styleVars[ '--lb-ls' ] = letterSpacing;
	}
	if ( textTransform ) {
		styleVars[ '--lb-tt' ] = textTransform;
	}
	if ( normalizedDdFontSize ) {
		styleVars[ '--lb-dd-fs' ] = normalizedDdFontSize;
	}
	if ( dropdownFontWeight ) {
		styleVars[ '--lb-dd-fw' ] = dropdownFontWeight;
	}

	const colorPairs = [
		[ 'btnTextColor', '--lb-btn-color' ],
		[ 'btnBgColor', '--lb-btn-bg' ],
		[ 'btnBorderColor', '--lb-btn-border' ],
		[ 'btnHoverTextColor', '--lb-btn-hover-color' ],
		[ 'btnHoverBgColor', '--lb-btn-hover-bg' ],
		[ 'btnHoverBorderColor', '--lb-btn-hover-border' ],
		[ 'inlineActiveTextColor', '--lb-inline-active-color' ],
		[ 'inlineActiveBgColor', '--lb-inline-active-bg' ],
		[ 'inlineActiveBorderColor', '--lb-inline-active-border' ],
		[ 'inlineSeparatorColor', '--lb-sep-color' ],
		[ 'dropdownBgColor', '--lb-dd-bg' ],
		[ 'dropdownBorderColor', '--lb-dd-border' ],
		[ 'dropdownTextColor', '--lb-dd-color' ],
		[ 'dropdownHoverTextColor', '--lb-dd-hover-color' ],
		[ 'dropdownHoverBgColor', '--lb-dd-hover-bg' ],
		[ 'dropdownActiveTextColor', '--lb-dd-active-color' ],
		[ 'dropdownActiveBgColor', '--lb-dd-active-bg' ],
	];
	colorPairs.forEach( ( [ key, cssVar ] ) => {
		if ( attributes[ key ] ) {
			styleVars[ cssVar ] = attributes[ key ];
		}
	} );

	const rootClasses = [
		'lb-switcher',
		'lb-editor-root',
		widthClass,
		`lb-switcher--editor-align-${ activeAlign }`,
		`lb-switcher--flag-${ flagShape }`,
		`lb-switcher--dd-${ dropdownAlign }`,
	]
		.filter( Boolean )
		.join( ' ' );

	const blockProps = useBlockProps( {
		className: rootClasses,
		style: styleVars,
		'data-lb-device': deviceLower,
	} );

	const renderFlagOrGlobe = ( item, useGlobe = false ) => {
		if ( useGlobe ) {
			return (
				<span className="lb-switcher__globe" aria-hidden="true">
					{ LANGBLOCK_ICONS.globe }
				</span>
			);
		}
		if ( ! showFlag || ! item ) {
			return null;
		}
		if ( item.customFlagUrl ) {
			return (
				<span className="lb-switcher__flag" aria-hidden="true">
					<img
						src={ item.customFlagUrl }
						alt=""
						className="lb-switcher__flag-img"
					/>
				</span>
			);
		}
		const svgUrl = getLocalFlagUrl(
			item.flagCode,
			flagShape,
			pllContext.flagsBaseUrl
		);
		if ( ! svgUrl ) {
			return null;
		}
		return (
			<span className="lb-switcher__flag" aria-hidden="true">
				<img
					src={ svgUrl }
					alt=""
					className="lb-switcher__flag-img"
				/>
			</span>
		);
	};

	const renderItemInner = ( item, useGlobe = false ) => {
		if ( ! item ) {
			return null;
		}
		const iconNode = renderFlagOrGlobe( item, useGlobe );
		let textVal = '';
		if ( labelFormat === 'full' ) {
			textVal = item.label || item.code;
		} else if ( labelFormat === 'code' ) {
			textVal = item.code || item.label;
		}
		if ( ! textVal && ! iconNode ) {
			textVal = item.code || item.label || 'LANG';
		}
		const textNode = textVal ? (
			<span className="lb-switcher__text">{ textVal }</span>
		) : null;

		return flagPosition === 'right' ? (
			<>
				{ textNode }
				{ iconNode }
			</>
		) : (
			<>
				{ iconNode }
				{ textNode }
			</>
		);
	};

	const sepCharMap = {
		none: '',
		pipe: '|',
		slash: '/',
		dot: '·',
	};
	const sepChar = sepCharMap[ inlineSeparator ] || '';

	const modeShortLabel = ( m ) =>
		m === 'dropdown'
			? __( 'Dropdown', 'langblock' )
			: m === 'button'
			? __( 'Button', 'langblock' )
			: __( 'Inline', 'langblock' );

	return (
		<>
			{ activeMode === 'dropdown' && (
				<BlockControls>
					<ToolbarGroup>
						<ToolbarButton
							isPressed={ previewDropdownOpen }
							onClick={ () =>
								setPreviewDropdownOpen( ( prev ) => ! prev )
							}
						>
							{ previewDropdownOpen
								? __( 'Close Menu Preview', 'langblock' )
								: __( 'Preview Menu Open', 'langblock' ) }
						</ToolbarButton>
					</ToolbarGroup>
				</BlockControls>
			) }

			<InspectorControls>
				<PanelBody
					title={ __( 'Language Source & Items', 'langblock' ) }
					initialOpen={ true }
				>
					<SelectControl
						label={ __( 'Data Source', 'langblock' ) }
						value={ sourceMode }
						options={ [
							{
								label: __(
									'Manual Links (Standalone)',
									'langblock'
								),
								value: 'manual',
							},
							{
								label: __(
									'Polylang (Automatic Sync)',
									'langblock'
								),
								value: 'polylang',
							},
						] }
						onChange={ ( val ) =>
							setAttributes( { sourceMode: val } )
						}
						__nextHasNoMarginBottom={ true }
						__next40pxDefaultSize={ true }
					/>

					<div style={ { marginTop: '14px' } }>
						<ToggleControl
							label={ __(
								'Hide Active / Current Language',
								'langblock'
							) }
							help={ __(
								'Hides the active language from the dropdown/inline list, or turns a 2-language setup into a single direct switch button.',
								'langblock'
							) }
							checked={ Boolean( hideCurrent ) }
							onChange={ ( val ) =>
								setAttributes( { hideCurrent: val } )
							}
							__nextHasNoMarginBottom={ true }
						/>
					</div>

					<hr className="lb-divider" />

					{ sourceMode === 'polylang' ? (
						<div className="lb-polylang-settings">
							{ pllContext.polylangActive ? (
								<Notice
									status="success"
									isDismissible={ false }
									className="lb-editor-notice"
								>
									{ pllContext.languages.length > 0
										? sprintf(
												/* translators: %s: Comma-separated detected Polylang languages. */
												__(
													'Polylang detected (%s). Page translations will link automatically.',
													'langblock'
												),
												pllContext.languages
													.map( ( l ) => l.code )
													.join( ' · ' )
										  )
										: __(
												'Polylang is active. Add languages under Languages → Languages.',
												'langblock'
										  ) }
								</Notice>
							) : (
								<Notice
									status="warning"
									isDismissible={ false }
									className="lb-editor-notice"
								>
									{ __(
										'Polylang is not active on this site. Showing sample TR / EN preview in the editor; block outputs nothing on the frontend until Polylang is activated or switched to Manual Links.',
										'langblock'
									) }
								</Notice>
							) }

							<SelectControl
								label={ __(
									'English Flag Style',
									'langblock'
								) }
								value={ englishFlag }
								options={ [
									{
										label: __(
											'United States (US)',
											'langblock'
										),
										value: 'us',
									},
									{
										label: __(
											'United Kingdom (GB)',
											'langblock'
										),
										value: 'gb',
									},
									{
										label: __(
											'Auto (Match Polylang Locale)',
											'langblock'
										),
										value: 'auto',
									},
								] }
								onChange={ ( val ) =>
									setAttributes( { englishFlag: val } )
								}
								__nextHasNoMarginBottom={ true }
								__next40pxDefaultSize={ true }
							/>

							<div style={ { marginTop: '12px' } }>
								<TextControl
									label={ __(
										'Flag Overrides (Optional)',
										'langblock'
									) }
									help={ __(
										'Map language slugs to bundled flag codes, e.g. en:us, ar:ae, pt:br',
										'langblock'
									) }
									placeholder="en:us, ar:ae"
									value={ flagOverrides }
									onChange={ ( val ) =>
										setAttributes( { flagOverrides: val } )
									}
									__nextHasNoMarginBottom={ true }
									__next40pxDefaultSize={ true }
								/>
							</div>

							<div style={ { marginTop: '12px' } }>
								<ToggleControl
									label={ __(
										'Link to Homepage if Untranslated',
										'langblock'
									) }
									checked={ Boolean( pllForceHome ) }
									onChange={ ( val ) =>
										setAttributes( { pllForceHome: val } )
									}
									__nextHasNoMarginBottom={ true }
								/>
							</div>

							<div style={ { marginTop: '10px' } }>
								<ToggleControl
									label={ __(
										'Hide Languages Missing Translation',
										'langblock'
									) }
									checked={ Boolean( pllHideUntranslated ) }
									onChange={ ( val ) =>
										setAttributes( {
											pllHideUntranslated: val,
										} )
									}
									__nextHasNoMarginBottom={ true }
								/>
							</div>

							<div style={ { marginTop: '10px' } }>
								<ToggleControl
									label={ __(
										'Hide Languages with No Published Posts',
										'langblock'
									) }
									checked={ Boolean( pllHideEmpty ) }
									onChange={ ( val ) =>
										setAttributes( { pllHideEmpty: val } )
									}
									__nextHasNoMarginBottom={ true }
								/>
							</div>
						</div>
					) : (
						<div className="lb-manual-list">
							{ safeManualItems.map( ( item, idx ) => (
								<div key={ idx } className="lb-manual-card">
									<div className="lb-manual-card__header">
										<span className="lb-manual-card__badge">
											{ item.code || `#${ idx + 1 }` }
											{ item.isCurrent
												? ` · ${ __(
														'Active',
														'langblock'
												  ) }`
												: '' }
										</span>
										<div className="lb-manual-card__actions">
											<button
												type="button"
												className="lb-mini-btn"
												disabled={ idx === 0 }
												onClick={ () =>
													moveManualItem( idx, -1 )
												}
												aria-label={ __(
													'Move up',
													'langblock'
												) }
											>
												↑
											</button>
											<button
												type="button"
												className="lb-mini-btn"
												disabled={
													idx ===
													safeManualItems.length - 1
												}
												onClick={ () =>
													moveManualItem( idx, 1 )
												}
												aria-label={ __(
													'Move down',
													'langblock'
												) }
											>
												↓
											</button>
											<button
												type="button"
												className="lb-mini-btn is-danger"
												disabled={
													safeManualItems.length <= 1
												}
												onClick={ () =>
													removeManualItem( idx )
												}
												aria-label={ __(
													'Remove language',
													'langblock'
												) }
											>
												×
											</button>
										</div>
									</div>

									<div className="lb-manual-card__row-2">
										<TextControl
											label={ __( 'Code', 'langblock' ) }
											value={ item.code }
											placeholder="EN"
											onChange={ ( val ) =>
												updateManualItem( idx, {
													code: val,
												} )
											}
											__nextHasNoMarginBottom={ true }
											__next40pxDefaultSize={ true }
										/>
										<TextControl
											label={ __( 'Label', 'langblock' ) }
											value={ item.label }
											placeholder="English"
											onChange={ ( val ) =>
												updateManualItem( idx, {
													label: val,
												} )
											}
											__nextHasNoMarginBottom={ true }
											__next40pxDefaultSize={ true }
										/>
									</div>

									<TextControl
										label={ __(
											'Target URL',
											'langblock'
										) }
										value={ item.url }
										placeholder="/en/"
										onChange={ ( val ) =>
											updateManualItem( idx, {
												url: val,
											} )
										}
										__nextHasNoMarginBottom={ true }
										__next40pxDefaultSize={ true }
									/>

									<div className="lb-manual-card__flag">
										<span className="lb-manual-card__sublabel">
											{ __( 'Flag Icon', 'langblock' ) }
										</span>
										<FlagPickerControl
											value={ item.flagCode }
											flagsBaseUrl={
												pllContext.flagsBaseUrl
											}
											onChange={ ( val ) =>
												updateManualItem( idx, {
													flagCode: val,
												} )
											}
										/>

										<MediaUploadCheck>
											<MediaUpload
												onSelect={ ( media ) =>
													updateManualItem( idx, {
														customFlagId:
															media?.id || 0,
														customFlagUrl:
															media?.sizes
																?.thumbnail
																?.url ||
															media?.url ||
															'',
													} )
												}
												allowedTypes={ [ 'image' ] }
												value={ item.customFlagId }
												render={ ( { open } ) => (
													<div className="lb-custom-flag-bar">
														<Button
															variant="tertiary"
															size="small"
															onClick={ open }
														>
															{ item.customFlagId
																? __(
																		'Replace Custom Icon',
																		'langblock'
																  )
																: __(
																		'Upload Custom Icon',
																		'langblock'
																  ) }
														</Button>
														{ item.customFlagId >
															0 && (
															<Button
																variant="tertiary"
																size="small"
																isDestructive={
																	true
																}
																onClick={ () =>
																	updateManualItem(
																		idx,
																		{
																			customFlagId: 0,
																			customFlagUrl:
																				'',
																		}
																	)
																}
															>
																{ __(
																	'Clear',
																	'langblock'
																) }
															</Button>
														) }
													</div>
												) }
											/>
										</MediaUploadCheck>
									</div>

									<div className="lb-manual-card__toggles">
										<ToggleControl
											label={ __(
												'Current Page Language',
												'langblock'
											) }
											checked={ item.isCurrent }
											onChange={ ( val ) =>
												updateManualItem( idx, {
													isCurrent: val,
												} )
											}
											__nextHasNoMarginBottom={ true }
										/>
										<ToggleControl
											label={ __(
												'Open in New Tab',
												'langblock'
											) }
											checked={ item.openInNewTab }
											onChange={ ( val ) =>
												updateManualItem( idx, {
													openInNewTab: val,
												} )
											}
											__nextHasNoMarginBottom={ true }
										/>
									</div>
								</div>
							) ) }

							<Button
								variant="secondary"
								onClick={ addManualItem }
								className="lb-add-lang-btn"
							>
								{ __( '+ Add Language', 'langblock' ) }
							</Button>
						</div>
					) }
				</PanelBody>

				<PanelBody
					title={ __(
						'Responsive Mode & Layout',
						'langblock'
					) }
					initialOpen={ true }
				>
					<SelectControl
						label={
							<ResponsiveLabel
								label={ __( 'Display Mode', 'langblock' ) }
								activeDevice={ activeDevice }
								onSelectDevice={ setPreviewDevice }
							/>
						}
						value={ activeMode }
						options={ MODE_OPTIONS }
						onChange={ ( val ) =>
							setAttributes( {
								[ `mode${ activeDevice }` ]: val,
							} )
						}
						help={ sprintf(
							/* translators: 1: Desktop mode, 2: Tablet mode, 3: Mobile mode. */
							__(
								'D: %1$s · T: %2$s · M: %3$s',
								'langblock'
							),
							modeShortLabel( modeDesktop ),
							modeShortLabel( modeTablet ),
							modeShortLabel( modeMobile )
						) }
						__nextHasNoMarginBottom={ true }
						__next40pxDefaultSize={ true }
					/>

					<div style={ { marginTop: '14px' } }>
						<SelectControl
							label={
								<ResponsiveLabel
									label={ __( 'Alignment', 'langblock' ) }
									activeDevice={ activeDevice }
									onSelectDevice={ setPreviewDevice }
								/>
							}
							value={ activeAlign }
							options={ ALIGN_OPTIONS }
							onChange={ ( val ) =>
								setAttributes( {
									[ `align${ activeDevice }` ]: val,
								} )
							}
							__nextHasNoMarginBottom={ true }
							__next40pxDefaultSize={ true }
						/>
					</div>

					<hr className="lb-divider" />

					<ContainerWidthControl
						attributes={ attributes }
						setAttributes={ setAttributes }
						activeDevice={ activeDevice }
						onSelectDevice={ setPreviewDevice }
						min={ 10 }
					/>
				</PanelBody>

				<PanelBody
					title={ __( 'Flag & Label Format', 'langblock' ) }
					initialOpen={ false }
				>
					<SelectControl
						label={ __( 'Label Format', 'langblock' ) }
						value={ labelFormat }
						options={ [
							{
								label: __(
									'Full Name (English / Türkçe)',
									'langblock'
								),
								value: 'full',
							},
							{
								label: __(
									'Short Code (EN / TR)',
									'langblock'
								),
								value: 'code',
							},
							{
								label: __( 'Flag Only (No Text)', 'langblock' ),
								value: 'none',
							},
						] }
						onChange={ ( val ) =>
							setAttributes( { labelFormat: val } )
						}
						__nextHasNoMarginBottom={ true }
						__next40pxDefaultSize={ true }
					/>

					<div style={ { marginTop: '14px' } }>
						<ToggleControl
							label={ __( 'Show Country Flag', 'langblock' ) }
							checked={ Boolean( showFlag ) }
							onChange={ ( val ) =>
								setAttributes( { showFlag: val } )
							}
							__nextHasNoMarginBottom={ true }
						/>
					</div>

					{ anyDropdown && (
						<div style={ { marginTop: '10px' } }>
							<ToggleControl
								label={ __(
									'Use Globe Icon on Dropdown Trigger',
									'langblock'
								) }
								checked={ Boolean( showGlobeFallback ) }
								onChange={ ( val ) =>
									setAttributes( { showGlobeFallback: val } )
								}
								__nextHasNoMarginBottom={ true }
							/>
						</div>
					) }

					{ ( showFlag || showGlobeFallback ) && (
						<>
							<div style={ { marginTop: '14px' } }>
								<SelectControl
									label={ __( 'Flag Shape', 'langblock' ) }
									value={ flagShape }
									options={ [
										{
											label: __(
												'Rounded Rectangle (4:3)',
												'langblock'
											),
											value: 'rounded',
										},
										{
											label: __(
												'Sharp Rectangle (4:3)',
												'langblock'
											),
											value: 'rect',
										},
										{
											label: __(
												'Circle (1:1)',
												'langblock'
											),
											value: 'circle',
										},
										{
											label: __(
												'Square (1:1)',
												'langblock'
											),
											value: 'square',
										},
									] }
									onChange={ ( val ) =>
										setAttributes( { flagShape: val } )
									}
									__nextHasNoMarginBottom={ true }
									__next40pxDefaultSize={ true }
								/>
							</div>

							<div style={ { marginTop: '14px' } }>
								<SelectControl
									label={ __( 'Icon Position', 'langblock' ) }
									value={ flagPosition }
									options={ [
										{
											label: __(
												'Left of Text',
												'langblock'
											),
											value: 'left',
										},
										{
											label: __(
												'Right of Text',
												'langblock'
											),
											value: 'right',
										},
									] }
									onChange={ ( val ) =>
										setAttributes( { flagPosition: val } )
									}
									__nextHasNoMarginBottom={ true }
									__next40pxDefaultSize={ true }
								/>
							</div>

							<div style={ { marginTop: '14px' } }>
								<RangeControl
									label={ __(
										'Flag / Icon Size (px)',
										'langblock'
									) }
									value={ flagSize }
									min={ 12 }
									max={ 40 }
									onChange={ ( val ) =>
										setAttributes( { flagSize: val ?? 20 } )
									}
									__nextHasNoMarginBottom={ true }
									__next40pxDefaultSize={ true }
								/>
							</div>

							<div style={ { marginTop: '14px' } }>
								<RangeControl
									label={ __(
										'Icon-to-Text Gap (px)',
										'langblock'
									) }
									value={ itemGap }
									min={ 2 }
									max={ 24 }
									onChange={ ( val ) =>
										setAttributes( { itemGap: val ?? 8 } )
									}
									__nextHasNoMarginBottom={ true }
									__next40pxDefaultSize={ true }
								/>
							</div>
						</>
					) }
				</PanelBody>

				{ ( anyDropdown || anyInline ) && (
					<PanelBody
						title={ __(
							'Dropdown & Inline Behavior',
							'langblock'
						) }
						initialOpen={ false }
					>
						{ anyDropdown && (
							<>
								<ToggleControl
									label={ __(
										'Preview Dropdown Open in Editor',
										'langblock'
									) }
									checked={ previewDropdownOpen }
									onChange={ setPreviewDropdownOpen }
									__nextHasNoMarginBottom={ true }
								/>

								<div style={ { marginTop: '10px' } }>
									<ToggleControl
										label={ __(
											'Open Dropdown on Hover (Desktop)',
											'langblock'
										) }
										checked={ Boolean(
											dropdownOpenOnHover
										) }
										onChange={ ( val ) =>
											setAttributes( {
												dropdownOpenOnHover: val,
											} )
										}
										__nextHasNoMarginBottom={ true }
									/>
								</div>

								<div style={ { marginTop: '10px' } }>
									<ToggleControl
										label={ __(
											'Show Chevron Arrow',
											'langblock'
										) }
										checked={ Boolean( showChevron ) }
										onChange={ ( val ) =>
											setAttributes( {
												showChevron: val,
											} )
										}
										__nextHasNoMarginBottom={ true }
									/>
								</div>

								{ showChevron && (
									<>
										<div style={ { marginTop: '12px' } }>
											<RangeControl
												label={ __(
													'Chevron Size (px)',
													'langblock'
												) }
												value={ chevronSize }
												min={ 10 }
												max={ 24 }
												onChange={ ( val ) =>
													setAttributes( {
														chevronSize: val ?? 14,
													} )
												}
												__nextHasNoMarginBottom={ true }
												__next40pxDefaultSize={ true }
											/>
										</div>
										<div style={ { marginTop: '12px' } }>
											<RangeControl
												label={ __(
													'Chevron Stroke Width',
													'langblock'
												) }
												value={ chevronStrokeWidth }
												min={ 1 }
												max={ 3.5 }
												step={ 0.25 }
												onChange={ ( val ) =>
													setAttributes( {
														chevronStrokeWidth:
															val ?? 2,
													} )
												}
												__nextHasNoMarginBottom={ true }
												__next40pxDefaultSize={ true }
											/>
										</div>
									</>
								) }

								<div style={ { marginTop: '12px' } }>
									<SelectControl
										label={ __(
											'Dropdown Menu Alignment',
											'langblock'
										) }
										value={ dropdownAlign }
										options={ ALIGN_OPTIONS }
										onChange={ ( val ) =>
											setAttributes( {
												dropdownAlign: val,
											} )
										}
										__nextHasNoMarginBottom={ true }
										__next40pxDefaultSize={ true }
									/>
								</div>

								<div style={ { marginTop: '12px' } }>
									<RangeControl
										label={ __(
											'Menu Top Offset (px)',
											'langblock'
										) }
										value={ dropdownOffset }
										min={ 0 }
										max={ 32 }
										onChange={ ( val ) =>
											setAttributes( {
												dropdownOffset: val ?? 8,
											} )
										}
										__nextHasNoMarginBottom={ true }
										__next40pxDefaultSize={ true }
									/>
								</div>

								<div style={ { marginTop: '12px' } }>
									<RangeControl
										label={ __(
											'Menu Min Width (px)',
											'langblock'
										) }
										value={ dropdownMinWidth }
										min={ 80 }
										max={ 360 }
										step={ 5 }
										onChange={ ( val ) =>
											setAttributes( {
												dropdownMinWidth: val ?? 150,
											} )
										}
										__nextHasNoMarginBottom={ true }
										__next40pxDefaultSize={ true }
									/>
								</div>
							</>
						) }

						{ anyDropdown && anyInline && (
							<hr className="lb-divider" />
						) }

						{ anyInline && (
							<>
								<RangeControl
									label={ __(
										'Inline List Gap (px)',
										'langblock'
									) }
									value={ inlineGap }
									min={ 0 }
									max={ 32 }
									onChange={ ( val ) =>
										setAttributes( {
											inlineGap: val ?? 10,
										} )
									}
									__nextHasNoMarginBottom={ true }
									__next40pxDefaultSize={ true }
								/>
								<div style={ { marginTop: '12px' } }>
									<SelectControl
										label={ __(
											'Inline Separator',
											'langblock'
										) }
										value={ inlineSeparator }
										options={ [
											{
												label: __(
													'None',
													'langblock'
												),
												value: 'none',
											},
											{
												label: __(
													'Vertical Bar ( | )',
													'langblock'
												),
												value: 'pipe',
											},
											{
												label: __(
													'Slash ( / )',
													'langblock'
												),
												value: 'slash',
											},
											{
												label: __(
													'Middle Dot ( · )',
													'langblock'
												),
												value: 'dot',
											},
										] }
										onChange={ ( val ) =>
											setAttributes( {
												inlineSeparator: val,
											} )
										}
										__nextHasNoMarginBottom={ true }
										__next40pxDefaultSize={ true }
									/>
								</div>
							</>
						) }
					</PanelBody>
				) }

				<PanelBody
					title={ __( 'Accessibility', 'langblock' ) }
					initialOpen={ false }
				>
					<TextControl
						label={ __(
							'Accessible Switcher Label',
							'langblock'
						) }
						placeholder={ __( 'Language switcher', 'langblock' ) }
						value={ ariaLabel }
						onChange={ ( val ) =>
							setAttributes( { ariaLabel: val } )
						}
						__nextHasNoMarginBottom={ true }
						__next40pxDefaultSize={ true }
					/>
				</PanelBody>
			</InspectorControls>

			<InspectorControls group="styles">
				<PanelBody
					title={ __(
						'Typography (WP Font Library)',
						'langblock'
					) }
					initialOpen={ true }
				>
					<SelectControl
						label={ __( 'Font Family', 'langblock' ) }
						value={ fontFamily }
						options={ fontFamilies }
						onChange={ ( val ) =>
							setAttributes( { fontFamily: val } )
						}
						help={ __(
							'Reads installed theme.json & WP Font Library fonts with zero external requests.',
							'langblock'
						) }
						__nextHasNoMarginBottom={ true }
						__next40pxDefaultSize={ true }
					/>

					<div className="lb-grid-2" style={ { marginTop: '12px' } }>
						<TextControl
							label={ __( 'Font Size', 'langblock' ) }
							placeholder={ __( 'Inherit (e.g. 15px)', 'langblock' ) }
							value={ fontSize }
							onChange={ ( val ) =>
								setAttributes( { fontSize: val } )
							}
							__nextHasNoMarginBottom={ true }
							__next40pxDefaultSize={ true }
						/>
						<SelectControl
							label={ __( 'Font Weight', 'langblock' ) }
							value={ fontWeight }
							options={ WEIGHT_OPTIONS }
							onChange={ ( val ) =>
								setAttributes( { fontWeight: val } )
							}
							__nextHasNoMarginBottom={ true }
							__next40pxDefaultSize={ true }
						/>
					</div>

					<div className="lb-grid-2" style={ { marginTop: '12px' } }>
						<SelectControl
							label={ __( 'Font Style', 'langblock' ) }
							value={ fontStyle }
							options={ [
								{
									label: __( 'Inherit', 'langblock' ),
									value: '',
								},
								{
									label: __( 'Normal', 'langblock' ),
									value: 'normal',
								},
								{
									label: __( 'Italic', 'langblock' ),
									value: 'italic',
								},
							] }
							onChange={ ( val ) =>
								setAttributes( { fontStyle: val } )
							}
							__nextHasNoMarginBottom={ true }
							__next40pxDefaultSize={ true }
						/>
						<SelectControl
							label={ __( 'Letter Case', 'langblock' ) }
							value={ textTransform }
							options={ [
								{
									label: __( 'Inherit', 'langblock' ),
									value: '',
								},
								{
									label: __( 'None', 'langblock' ),
									value: 'none',
								},
								{
									label: __( 'UPPERCASE', 'langblock' ),
									value: 'uppercase',
								},
								{
									label: __( 'lowercase', 'langblock' ),
									value: 'lowercase',
								},
								{
									label: __( 'Capitalize', 'langblock' ),
									value: 'capitalize',
								},
							] }
							onChange={ ( val ) =>
								setAttributes( { textTransform: val } )
							}
							__nextHasNoMarginBottom={ true }
							__next40pxDefaultSize={ true }
						/>
					</div>

					<div className="lb-grid-2" style={ { marginTop: '12px' } }>
						<TextControl
							label={ __( 'Line Height', 'langblock' ) }
							placeholder="1.2"
							value={ lineHeight }
							onChange={ ( val ) =>
								setAttributes( { lineHeight: val } )
							}
							__nextHasNoMarginBottom={ true }
							__next40pxDefaultSize={ true }
						/>
						<TextControl
							label={ __( 'Letter Spacing', 'langblock' ) }
							placeholder="0px"
							value={ letterSpacing }
							onChange={ ( val ) =>
								setAttributes( { letterSpacing: val } )
							}
							__nextHasNoMarginBottom={ true }
							__next40pxDefaultSize={ true }
						/>
					</div>

					{ anyDropdown && (
						<>
							<hr className="lb-divider" />
							<div className="lb-grid-2">
								<TextControl
									label={ __(
										'Dropdown Font Size',
										'langblock'
									) }
									placeholder={ __( 'Inherit', 'langblock' ) }
									value={ dropdownFontSize }
									onChange={ ( val ) =>
										setAttributes( {
											dropdownFontSize: val,
										} )
									}
									__nextHasNoMarginBottom={ true }
									__next40pxDefaultSize={ true }
								/>
								<SelectControl
									label={ __(
										'Dropdown Weight',
										'langblock'
									) }
									value={ dropdownFontWeight }
									options={ WEIGHT_OPTIONS }
									onChange={ ( val ) =>
										setAttributes( {
											dropdownFontWeight: val,
										} )
									}
									__nextHasNoMarginBottom={ true }
									__next40pxDefaultSize={ true }
								/>
							</div>
						</>
					) }
				</PanelBody>

				<PanelBody
					title={ __(
						'Button & Trigger Styling',
						'langblock'
					) }
					initialOpen={ true }
				>
					<RangeControl
						label={ __( 'Vertical Padding (px)', 'langblock' ) }
						value={ btnPaddingY }
						min={ 0 }
						max={ 32 }
						onChange={ ( val ) =>
							setAttributes( { btnPaddingY: val ?? 7 } )
						}
						__nextHasNoMarginBottom={ true }
						__next40pxDefaultSize={ true }
					/>
					<div style={ { marginTop: '12px' } }>
						<RangeControl
							label={ __(
								'Horizontal Padding (px)',
								'langblock'
							) }
							value={ btnPaddingX }
							min={ 0 }
							max={ 40 }
							onChange={ ( val ) =>
								setAttributes( { btnPaddingX: val ?? 12 } )
							}
							__nextHasNoMarginBottom={ true }
							__next40pxDefaultSize={ true }
						/>
					</div>
					<div style={ { marginTop: '12px' } }>
						<RangeControl
							label={ __( 'Border Width (px)', 'langblock' ) }
							value={ btnBorderWidth }
							min={ 0 }
							max={ 6 }
							onChange={ ( val ) =>
								setAttributes( { btnBorderWidth: val ?? 0 } )
							}
							__nextHasNoMarginBottom={ true }
							__next40pxDefaultSize={ true }
						/>
					</div>
					<div style={ { marginTop: '12px' } }>
						<RangeControl
							label={ __( 'Border Radius (px)', 'langblock' ) }
							value={ btnBorderRadius }
							min={ 0 }
							max={ 50 }
							onChange={ ( val ) =>
								setAttributes( { btnBorderRadius: val ?? 8 } )
							}
							__nextHasNoMarginBottom={ true }
							__next40pxDefaultSize={ true }
						/>
					</div>
					<div style={ { marginTop: '12px' } }>
						<SelectControl
							label={ __( 'Button Shadow', 'langblock' ) }
							value={ btnShadow }
							options={ [
								{
									label: __( 'None', 'langblock' ),
									value: 'none',
								},
								{
									label: __( 'Subtle (SM)', 'langblock' ),
									value: 'sm',
								},
								{
									label: __( 'Medium (MD)', 'langblock' ),
									value: 'md',
								},
								{
									label: __( 'Large (LG)', 'langblock' ),
									value: 'lg',
								},
							] }
							onChange={ ( val ) =>
								setAttributes( { btnShadow: val } )
							}
							__nextHasNoMarginBottom={ true }
							__next40pxDefaultSize={ true }
						/>
					</div>

					<StateTabs
						value={ btnStateTab }
						onChange={ setBtnStateTab }
						ariaLabel={ __( 'Button color state', 'langblock' ) }
						options={
							anyInline
								? [
										{
											label: __( 'Normal', 'langblock' ),
											value: 'normal',
										},
										{
											label: __( 'Hover', 'langblock' ),
											value: 'hover',
										},
										{
											label: __( 'Active', 'langblock' ),
											value: 'active',
										},
								  ]
								: [
										{
											label: __( 'Normal', 'langblock' ),
											value: 'normal',
										},
										{
											label: __( 'Hover', 'langblock' ),
											value: 'hover',
										},
								  ]
						}
					/>

					<div className="lb-color-group">
						{ btnStateTab === 'normal' && (
							<>
								<ThemeColorControl
									label={ __( 'Text Color', 'langblock' ) }
									value={ btnTextColor }
									defaultValue=""
									palettes={ colorPalettes }
									onChange={ ( val ) =>
										setAttributes( { btnTextColor: val } )
									}
								/>
								<ThemeColorControl
									label={ __( 'Background', 'langblock' ) }
									value={ btnBgColor }
									defaultValue=""
									palettes={ colorPalettes }
									onChange={ ( val ) =>
										setAttributes( { btnBgColor: val } )
									}
								/>
								<ThemeColorControl
									label={ __( 'Border Color', 'langblock' ) }
									value={ btnBorderColor }
									defaultValue=""
									palettes={ colorPalettes }
									onChange={ ( val ) =>
										setAttributes( { btnBorderColor: val } )
									}
								/>
							</>
						) }

						{ btnStateTab === 'hover' && (
							<>
								<ThemeColorControl
									label={ __(
										'Hover Text Color',
										'langblock'
									) }
									value={ btnHoverTextColor }
									defaultValue=""
									palettes={ colorPalettes }
									onChange={ ( val ) =>
										setAttributes( {
											btnHoverTextColor: val,
										} )
									}
								/>
								<ThemeColorControl
									label={ __(
										'Hover Background',
										'langblock'
									) }
									value={ btnHoverBgColor }
									defaultValue=""
									palettes={ colorPalettes }
									onChange={ ( val ) =>
										setAttributes( {
											btnHoverBgColor: val,
										} )
									}
								/>
								<ThemeColorControl
									label={ __(
										'Hover Border Color',
										'langblock'
									) }
									value={ btnHoverBorderColor }
									defaultValue=""
									palettes={ colorPalettes }
									onChange={ ( val ) =>
										setAttributes( {
											btnHoverBorderColor: val,
										} )
									}
								/>
							</>
						) }

						{ btnStateTab === 'active' && anyInline && (
							<>
								<ThemeColorControl
									label={ __(
										'Active Text (Inline)',
										'langblock'
									) }
									value={ inlineActiveTextColor }
									defaultValue=""
									palettes={ colorPalettes }
									onChange={ ( val ) =>
										setAttributes( {
											inlineActiveTextColor: val,
										} )
									}
								/>
								<ThemeColorControl
									label={ __(
										'Active Background',
										'langblock'
									) }
									value={ inlineActiveBgColor }
									defaultValue=""
									palettes={ colorPalettes }
									onChange={ ( val ) =>
										setAttributes( {
											inlineActiveBgColor: val,
										} )
									}
								/>
								<ThemeColorControl
									label={ __(
										'Active Border',
										'langblock'
									) }
									value={ inlineActiveBorderColor }
									defaultValue=""
									palettes={ colorPalettes }
									onChange={ ( val ) =>
										setAttributes( {
											inlineActiveBorderColor: val,
										} )
									}
								/>
							</>
						) }

						{ anyInline && inlineSeparator !== 'none' && (
							<ThemeColorControl
								label={ __( 'Separator Color', 'langblock' ) }
								value={ inlineSeparatorColor }
								defaultValue=""
								palettes={ colorPalettes }
								onChange={ ( val ) =>
									setAttributes( {
										inlineSeparatorColor: val,
									} )
								}
							/>
						) }
					</div>
				</PanelBody>

				{ anyDropdown && (
					<PanelBody
						title={ __(
							'Dropdown Menu Styling',
							'langblock'
						) }
						initialOpen={ false }
					>
						<ToggleControl
							label={ __(
								'Keep Dropdown Open on Canvas',
								'langblock'
							) }
							checked={ previewDropdownOpen }
							onChange={ setPreviewDropdownOpen }
							__nextHasNoMarginBottom={ true }
						/>

						<div style={ { marginTop: '12px' } }>
							<RangeControl
								label={ __(
									'Box Inner Padding (px)',
									'langblock'
								) }
								value={ dropdownPadding }
								min={ 0 }
								max={ 24 }
								onChange={ ( val ) =>
									setAttributes( {
										dropdownPadding: val ?? 6,
									} )
								}
								__nextHasNoMarginBottom={ true }
								__next40pxDefaultSize={ true }
							/>
						</div>

						<div style={ { marginTop: '12px' } }>
							<RangeControl
								label={ __(
									'Item Vertical Padding (px)',
									'langblock'
								) }
								value={ dropdownItemPaddingY }
								min={ 2 }
								max={ 24 }
								onChange={ ( val ) =>
									setAttributes( {
										dropdownItemPaddingY: val ?? 8,
									} )
								}
								__nextHasNoMarginBottom={ true }
								__next40pxDefaultSize={ true }
							/>
						</div>

						<div style={ { marginTop: '12px' } }>
							<RangeControl
								label={ __(
									'Item Horizontal Padding (px)',
									'langblock'
								) }
								value={ dropdownItemPaddingX }
								min={ 4 }
								max={ 32 }
								onChange={ ( val ) =>
									setAttributes( {
										dropdownItemPaddingX: val ?? 12,
									} )
								}
								__nextHasNoMarginBottom={ true }
								__next40pxDefaultSize={ true }
							/>
						</div>

						<div style={ { marginTop: '12px' } }>
							<RangeControl
								label={ __(
									'Gap Between Items (px)',
									'langblock'
								) }
								value={ dropdownItemGap }
								min={ 0 }
								max={ 16 }
								onChange={ ( val ) =>
									setAttributes( {
										dropdownItemGap: val ?? 2,
									} )
								}
								__nextHasNoMarginBottom={ true }
								__next40pxDefaultSize={ true }
							/>
						</div>

						<div style={ { marginTop: '12px' } }>
							<RangeControl
								label={ __(
									'Box Border Width (px)',
									'langblock'
								) }
								value={ dropdownBorderWidth }
								min={ 0 }
								max={ 6 }
								onChange={ ( val ) =>
									setAttributes( {
										dropdownBorderWidth: val ?? 1,
									} )
								}
								__nextHasNoMarginBottom={ true }
								__next40pxDefaultSize={ true }
							/>
						</div>

						<div style={ { marginTop: '12px' } }>
							<RangeControl
								label={ __(
									'Box Border Radius (px)',
									'langblock'
								) }
								value={ dropdownBorderRadius }
								min={ 0 }
								max={ 32 }
								onChange={ ( val ) =>
									setAttributes( {
										dropdownBorderRadius: val ?? 10,
									} )
								}
								__nextHasNoMarginBottom={ true }
								__next40pxDefaultSize={ true }
							/>
						</div>

						<div style={ { marginTop: '12px' } }>
							<RangeControl
								label={ __(
									'Item Border Radius (px)',
									'langblock'
								) }
								value={ dropdownItemRadius }
								min={ 0 }
								max={ 24 }
								onChange={ ( val ) =>
									setAttributes( {
										dropdownItemRadius: val ?? 6,
									} )
								}
								__nextHasNoMarginBottom={ true }
								__next40pxDefaultSize={ true }
							/>
						</div>

						<div style={ { marginTop: '12px' } }>
							<SelectControl
								label={ __(
									'Dropdown Box Shadow',
									'langblock'
								) }
								value={ dropdownShadow }
								options={ [
									{
										label: __( 'None', 'langblock' ),
										value: 'none',
									},
									{
										label: __( 'Subtle (SM)', 'langblock' ),
										value: 'sm',
									},
									{
										label: __( 'Medium (MD)', 'langblock' ),
										value: 'md',
									},
									{
										label: __( 'Large (LG)', 'langblock' ),
										value: 'lg',
									},
									{
										label: __(
											'Extra Large (XL)',
											'langblock'
										),
										value: 'xl',
									},
								] }
								onChange={ ( val ) =>
									setAttributes( { dropdownShadow: val } )
								}
								__nextHasNoMarginBottom={ true }
								__next40pxDefaultSize={ true }
							/>
						</div>

						<hr className="lb-divider" />

						<div className="lb-color-group">
							<ThemeColorControl
								label={ __(
									'Menu Box Background',
									'langblock'
								) }
								value={ dropdownBgColor }
								defaultValue=""
								palettes={ colorPalettes }
								onChange={ ( val ) =>
									setAttributes( { dropdownBgColor: val } )
								}
							/>
							<ThemeColorControl
								label={ __( 'Menu Box Border', 'langblock' ) }
								value={ dropdownBorderColor }
								defaultValue=""
								palettes={ colorPalettes }
								onChange={ ( val ) =>
									setAttributes( {
										dropdownBorderColor: val,
									} )
								}
							/>
						</div>

						<StateTabs
							value={ ddStateTab }
							onChange={ setDdStateTab }
							ariaLabel={ __(
								'Dropdown item color state',
								'langblock'
							) }
							options={ [
								{
									label: __( 'Normal', 'langblock' ),
									value: 'normal',
								},
								{
									label: __( 'Hover', 'langblock' ),
									value: 'hover',
								},
								{
									label: __( 'Active', 'langblock' ),
									value: 'active',
								},
							] }
						/>

						<div className="lb-color-group">
							{ ddStateTab === 'normal' && (
								<ThemeColorControl
									label={ __(
										'Item Text Color',
										'langblock'
									) }
									value={ dropdownTextColor }
									defaultValue=""
									palettes={ colorPalettes }
									onChange={ ( val ) =>
										setAttributes( {
											dropdownTextColor: val,
										} )
									}
								/>
							) }

							{ ddStateTab === 'hover' && (
								<>
									<ThemeColorControl
										label={ __(
											'Hover Text Color',
											'langblock'
										) }
										value={ dropdownHoverTextColor }
										defaultValue=""
										palettes={ colorPalettes }
										onChange={ ( val ) =>
											setAttributes( {
												dropdownHoverTextColor: val,
											} )
										}
									/>
									<ThemeColorControl
										label={ __(
											'Hover Background',
											'langblock'
										) }
										value={ dropdownHoverBgColor }
										defaultValue=""
										palettes={ colorPalettes }
										onChange={ ( val ) =>
											setAttributes( {
												dropdownHoverBgColor: val,
											} )
										}
									/>
								</>
							) }

							{ ddStateTab === 'active' && (
								<>
									<ThemeColorControl
										label={ __(
											'Active Item Text',
											'langblock'
										) }
										value={ dropdownActiveTextColor }
										defaultValue=""
										palettes={ colorPalettes }
										onChange={ ( val ) =>
											setAttributes( {
												dropdownActiveTextColor: val,
											} )
										}
									/>
									<ThemeColorControl
										label={ __(
											'Active Item Background',
											'langblock'
										) }
										value={ dropdownActiveBgColor }
										defaultValue=""
										palettes={ colorPalettes }
										onChange={ ( val ) =>
											setAttributes( {
												dropdownActiveBgColor: val,
											} )
										}
									/>
								</>
							) }
						</div>
					</PanelBody>
				) }
			</InspectorControls>

			<div { ...blockProps }>
				{ activeMode === 'dropdown' && currentItem && (
					<div className="lb-switcher__view lb-switcher__view--editor-active">
						<div
							className={ `lb-switcher__dropdown${
								previewDropdownOpen ? ' is-open' : ''
							}` }
						>
							<button
								type="button"
								className="lb-switcher__btn lb-switcher__trigger"
								aria-expanded={ previewDropdownOpen }
								onClick={ () =>
									setPreviewDropdownOpen( ( prev ) => ! prev )
								}
							>
								{ renderItemInner(
									currentItem,
									showGlobeFallback
								) }
								{ showChevron && (
									<span
										className="lb-switcher__chevron"
										aria-hidden="true"
									>
										<svg
											viewBox="0 0 24 24"
											fill="none"
											xmlns="http://www.w3.org/2000/svg"
										>
											<path
												d="M6 9L12 15L18 9"
												stroke="currentColor"
												strokeWidth={
													chevronStrokeWidth
												}
												strokeLinecap="round"
												strokeLinejoin="round"
											/>
										</svg>
									</span>
								) }
							</button>

							{ previewDropdownOpen &&
								dropdownItems.length > 0 && (
									<ul
										className="lb-switcher__menu"
										role="list"
									>
										{ dropdownItems.map( ( ddItem, i ) => (
											<li
												key={ i }
												className="lb-switcher__menu-item"
											>
												<span
													className={ `lb-switcher__menu-link${
														ddItem.isCurrent
															? ' is-active'
															: ''
													}` }
												>
													{ renderItemInner(
														ddItem,
														false
													) }
												</span>
											</li>
										) ) }
									</ul>
								) }
						</div>
					</div>
				) }

				{ activeMode === 'button' && (
					<div className="lb-switcher__view lb-switcher__view--editor-active">
						{ buttonTarget ? (
							<span className="lb-switcher__btn lb-switcher__single-link">
								{ renderItemInner( buttonTarget, false ) }
							</span>
						) : (
							<span className="lb-editor-empty-hint">
								{ __(
									'Add a target language or disable "Hide Active Language".',
									'langblock'
								) }
							</span>
						) }
					</div>
				) }

				{ activeMode === 'inline' && (
					<div className="lb-switcher__view lb-switcher__view--editor-active">
						{ inlineItems.length > 0 ? (
							<ul className="lb-switcher__inline" role="list">
								{ inlineItems.map( ( inItem, idx ) => (
									<li
										key={ idx }
										className="lb-switcher__inline-item-wrap"
									>
										{ idx > 0 && sepChar && (
											<span
												className="lb-switcher__sep"
												aria-hidden="true"
											>
												{ sepChar }
											</span>
										) }
										<span
											className={ `lb-switcher__btn lb-switcher__inline-link${
												inItem.isCurrent
													? ' is-active'
													: ''
											}` }
										>
											{ renderItemInner( inItem, false ) }
										</span>
									</li>
								) ) }
							</ul>
						) : (
							<span className="lb-editor-empty-hint">
								{ __(
									'No visible languages for Inline List.',
									'langblock'
								) }
							</span>
						) }
					</div>
				) }
			</div>
		</>
	);
}