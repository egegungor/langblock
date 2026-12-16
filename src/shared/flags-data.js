export const BUNDLED_FLAGS = [
	{ code: 'tr', name: 'Türkiye' },
	{ code: 'us', name: 'United States' },
	{ code: 'gb', name: 'United Kingdom' },
	{ code: 'de', name: 'Germany' },
	{ code: 'fr', name: 'France' },
	{ code: 'es', name: 'Spain' },
	{ code: 'it', name: 'Italy' },
	{ code: 'nl', name: 'Netherlands' },
	{ code: 'pt', name: 'Portugal' },
	{ code: 'br', name: 'Brazil' },
	{ code: 'ru', name: 'Russia' },
	{ code: 'ua', name: 'Ukraine' },
	{ code: 'pl', name: 'Poland' },
	{ code: 'gr', name: 'Greece' },
	{ code: 'az', name: 'Azerbaijan' },
	{ code: 'ar', name: 'Argentina' },
	{ code: 'sa', name: 'Saudi Arabia' },
	{ code: 'ae', name: 'United Arab Emirates' },
	{ code: 'eg', name: 'Egypt' },
	{ code: 'il', name: 'Israel' },
	{ code: 'ir', name: 'Iran' },
	{ code: 'cn', name: 'China' },
	{ code: 'tw', name: 'Taiwan' },
	{ code: 'jp', name: 'Japan' },
	{ code: 'kr', name: 'South Korea' },
	{ code: 'in', name: 'India' },
	{ code: 'id', name: 'Indonesia' },
	{ code: 'my', name: 'Malaysia' },
	{ code: 'th', name: 'Thailand' },
	{ code: 'vn', name: 'Vietnam' },
	{ code: 'ph', name: 'Philippines' },
	{ code: 'se', name: 'Sweden' },
	{ code: 'no', name: 'Norway' },
	{ code: 'dk', name: 'Denmark' },
	{ code: 'fi', name: 'Finland' },
	{ code: 'is', name: 'Iceland' },
	{ code: 'ie', name: 'Ireland' },
	{ code: 'be', name: 'Belgium' },
	{ code: 'at', name: 'Austria' },
	{ code: 'ch', name: 'Switzerland' },
	{ code: 'cz', name: 'Czechia' },
	{ code: 'sk', name: 'Slovakia' },
	{ code: 'hu', name: 'Hungary' },
	{ code: 'ro', name: 'Romania' },
	{ code: 'bg', name: 'Bulgaria' },
	{ code: 'hr', name: 'Croatia' },
	{ code: 'rs', name: 'Serbia' },
	{ code: 'si', name: 'Slovenia' },
	{ code: 'ba', name: 'Bosnia & Herzegovina' },
	{ code: 'al', name: 'Albania' },
	{ code: 'mk', name: 'North Macedonia' },
	{ code: 'ee', name: 'Estonia' },
	{ code: 'lv', name: 'Latvia' },
	{ code: 'lt', name: 'Lithuania' },
	{ code: 'ge', name: 'Georgia' },
	{ code: 'kz', name: 'Kazakhstan' },
	{ code: 'uz', name: 'Uzbekistan' },
	{ code: 'ca', name: 'Canada' },
	{ code: 'au', name: 'Australia' },
	{ code: 'mx', name: 'Mexico' },
	{ code: 'za', name: 'South Africa' },
	{ code: 'eu', name: 'European Union' },
];

export function getLocalFlagUrl( flagCode, flagShape = 'rounded', baseOverride = '' ) {
	if ( ! flagCode || typeof flagCode !== 'string' || flagCode === 'none' ) {
		return '';
	}
	const clean = flagCode.trim().toLowerCase();
	if ( ! clean ) {
		return '';
	}
	const base =
		baseOverride ||
		( typeof window !== 'undefined' &&
			window.langblockEditorConfig?.flagsBaseUrl ) ||
		'';
	if ( ! base ) {
		return '';
	}
	const ratio =
		flagShape === 'circle' || flagShape === 'square' ? '1x1' : '4x3';
	return `${ base }${ ratio }/${ clean }.svg`;
}