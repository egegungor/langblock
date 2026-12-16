/**
 * LangBlock — Conditional Accessible Dropdown Controller.
 * Loaded strictly on pages where at least one breakpoint uses Dropdown mode.
 */
( function () {
	'use strict';

	const instances = [];

	function closeAllExcept( activeInstance ) {
		instances.forEach( ( inst ) => {
			if ( inst !== activeInstance ) {
				inst.close( false );
			}
		} );
	}

	function initDropdown( rootEl ) {
		if ( rootEl.dataset.lbReady === 'true' ) {
			return;
		}

		const dropdownEl = rootEl.querySelector( '.lb-switcher__dropdown' );
		const triggerEl = rootEl.querySelector( '.lb-switcher__trigger' );
		const menuEl = rootEl.querySelector( '.lb-switcher__menu' );

		if ( ! dropdownEl || ! triggerEl || ! menuEl ) {
			return;
		}

		rootEl.dataset.lbReady = 'true';

		const allowHover = rootEl.getAttribute( 'data-lb-dropdown' ) === 'hover';
		const menuLinks = Array.from(
			menuEl.querySelectorAll( 'a.lb-switcher__menu-link' )
		);
		let hoverCloseTimer = null;

		const clearHoverTimer = () => {
			if ( hoverCloseTimer ) {
				window.clearTimeout( hoverCloseTimer );
				hoverCloseTimer = null;
			}
		};

		const isOpen = () => dropdownEl.classList.contains( 'is-open' );

		const open = () => {
			clearHoverTimer();
			closeAllExcept( api );
			dropdownEl.classList.add( 'is-open' );
			triggerEl.setAttribute( 'aria-expanded', 'true' );
			menuEl.hidden = false;
		};

		const close = ( restoreFocus = false ) => {
			clearHoverTimer();
			if ( ! isOpen() ) {
				return;
			}
			dropdownEl.classList.remove( 'is-open' );
			triggerEl.setAttribute( 'aria-expanded', 'false' );
			menuEl.hidden = true;
			if ( restoreFocus ) {
				triggerEl.focus();
			}
		};

		const api = { rootEl, dropdownEl, close, isOpen };
		instances.push( api );

		triggerEl.addEventListener( 'click', ( event ) => {
			event.stopPropagation();
			if ( isOpen() ) {
				close( false );
			} else {
				open();
			}
		} );

		triggerEl.addEventListener( 'keydown', ( event ) => {
			if ( event.key === 'ArrowDown' && menuLinks.length > 0 ) {
				event.preventDefault();
				open();
				menuLinks[ 0 ].focus();
			} else if ( event.key === 'Escape' && isOpen() ) {
				event.preventDefault();
				close( true );
			}
		} );

		menuEl.addEventListener( 'keydown', ( event ) => {
			if ( event.key === 'Escape' ) {
				event.preventDefault();
				close( true );
				return;
			}

			if ( menuLinks.length === 0 ) {
				return;
			}

			const currentIdx = menuLinks.indexOf(
				rootEl.ownerDocument.activeElement
			);

			if ( event.key === 'ArrowDown' ) {
				event.preventDefault();
				const nextIdx =
					currentIdx >= 0
						? ( currentIdx + 1 ) % menuLinks.length
						: 0;
				menuLinks[ nextIdx ].focus();
			} else if ( event.key === 'ArrowUp' ) {
				event.preventDefault();
				const prevIdx =
					currentIdx > 0
						? currentIdx - 1
						: menuLinks.length - 1;
				menuLinks[ prevIdx ].focus();
			} else if ( event.key === 'Home' ) {
				event.preventDefault();
				menuLinks[ 0 ].focus();
			} else if ( event.key === 'End' ) {
				event.preventDefault();
				menuLinks[ menuLinks.length - 1 ].focus();
			}
		} );

		dropdownEl.addEventListener( 'focusout', ( event ) => {
			const nextTarget = event.relatedTarget;
			if ( nextTarget && ! dropdownEl.contains( nextTarget ) ) {
				close( false );
			}
		} );

		if ( allowHover ) {
			dropdownEl.addEventListener( 'pointerenter', ( event ) => {
				if (
					event.pointerType === 'mouse' &&
					window.innerWidth >= 1025
				) {
					open();
				}
			} );

			dropdownEl.addEventListener( 'pointerleave', ( event ) => {
				if (
					event.pointerType === 'mouse' &&
					window.innerWidth >= 1025
				) {
					clearHoverTimer();
					hoverCloseTimer = window.setTimeout( () => {
						close( false );
					}, 140 );
				}
			} );
		}
	}

	function bootAll() {
		document
			.querySelectorAll( '.lb-switcher[data-lb-dropdown]' )
			.forEach( initDropdown );

		document.addEventListener( 'pointerdown', ( event ) => {
			instances.forEach( ( inst ) => {
				if (
					inst.isOpen() &&
					! inst.dropdownEl.contains( event.target )
				) {
					inst.close( false );
				}
			} );
		} );
	}

	if ( document.readyState === 'loading' ) {
		document.addEventListener( 'DOMContentLoaded', bootAll );
	} else {
		bootAll();
	}
} )();