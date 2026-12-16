import { registerBlockType } from '@wordpress/blocks';
import metadata from './block.json';
import Edit from './edit';
import { LANGBLOCK_ICONS } from '../../shared/icons';
import './style.scss';
import './editor.scss';

registerBlockType( metadata.name, {
	icon: LANGBLOCK_ICONS.switcher,
	edit: Edit,
	save: () => null,
} );