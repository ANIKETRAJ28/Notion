import { Extension } from '@tiptap/core';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { ReactRenderer } from '@tiptap/react';
import tippy, { type Instance } from 'tippy.js';

import { BlockControls } from '../components/editor/BlockControls';
import type { HoveredBlock } from '../schema/block-controls.type';
import { getBlockById } from '../util/get-block-by-id';
import { getHoveredBlock } from '../util/get-hovered-block';

export const blockControlsPluginKey = new PluginKey('blockControls');

const HIDE_DELAY = 250;
const CONTROLS_HEIGHT = 28;
const CONTROLS_GAP = 4;

export const BlockControlsExtension = Extension.create({
  name: 'blockControls',

  addProseMirrorPlugins() {
    const editor = this.editor;

    return [
      new Plugin({
        key: blockControlsPluginKey,

        view: (view) => {
          let hoveredBlock: HoveredBlock | null = null;
          let isMenuOpen = false;

          let component: ReactRenderer | null = null;
          let popup: Instance | null = null;

          let hideTimer: ReturnType<typeof setTimeout> | null = null;

          const cancelHide = () => {
            if (hideTimer !== null) {
              clearTimeout(hideTimer);
              hideTimer = null;
            }
          };

          const hideControls = () => {
            if (isMenuOpen) {
              return;
            }

            cancelHide();

            hoveredBlock = null;

            popup?.hide();
          };

          const destroyControls = () => {
            cancelHide();

            isMenuOpen = false;
            hoveredBlock = null;

            popup?.destroy();
            component?.destroy();

            popup = null;
            component = null;

            cancelHide();
          };

          const scheduleHide = () => {
            if (isMenuOpen || hideTimer !== null) {
              return;
            }

            hideTimer = setTimeout(() => {
              hideTimer = null;

              hideControls();
            }, HIDE_DELAY);
          };

          const handleMenuOpenChange = (open: boolean) => {
            isMenuOpen = open;

            cancelHide();

            if (!open) {
              scheduleHide();
            }
          };

          const getReferenceRect = (block: HoveredBlock): DOMRect => {
            const contentElement = block.element.firstElementChild ?? block.element;

            const rect = contentElement.getBoundingClientRect();

            const styles = window.getComputedStyle(contentElement);

            const fontSize = parseFloat(styles.fontSize) || 16;

            const lineHeight = parseFloat(styles.lineHeight) || fontSize * 1.5;

            const paddingTop = parseFloat(styles.paddingTop) || 0;

            const borderTop = parseFloat(styles.borderTopWidth) || 0;

            const centerY = rect.top + borderTop + paddingTop + lineHeight / 2;

            return new DOMRect(rect.left, centerY - CONTROLS_HEIGHT / 2, 0, CONTROLS_HEIGHT);
          };

          const isInsideHoverArea = (event: MouseEvent): boolean => {
            if (!hoveredBlock || !popup?.state.isVisible) {
              return false;
            }

            if (!hoveredBlock.element.isConnected) {
              return false;
            }

            const referenceRect = getReferenceRect(hoveredBlock);

            const popupRect = popup.popper.getBoundingClientRect();

            const left = Math.min(popupRect.left, referenceRect.left) - 4;

            const right = referenceRect.left + 2;

            const top = Math.min(popupRect.top, referenceRect.top) - 6;

            const bottom = Math.max(popupRect.bottom, referenceRect.bottom) + 6;

            return event.clientX >= left && event.clientX <= right && event.clientY >= top && event.clientY <= bottom;
          };

          const showControls = (block: HoveredBlock) => {
            if (isMenuOpen) {
              return;
            }

            cancelHide();

            if (hoveredBlock?.id === block.id && hoveredBlock.element === block.element && popup?.state.isVisible) {
              return;
            }

            hoveredBlock = block;

            if (!component) {
              component = new ReactRenderer(BlockControls, {
                editor,

                props: {
                  editor,
                  blockId: block.id,
                  onMenuOpenChange: handleMenuOpenChange,
                },
              });
            } else {
              component.updateProps({
                blockId: block.id,
              });
            }

            if (!popup) {
              popup = tippy(document.body, {
                content: component.element,

                getReferenceClientRect: () => getReferenceRect(block),

                appendTo: () => document.body,

                trigger: 'manual',

                placement: 'left',

                interactive: true,

                interactiveBorder: 12,

                hideOnClick: false,

                arrow: false,

                animation: false,

                duration: 0,

                offset: [0, CONTROLS_GAP],

                maxWidth: 'none',

                theme: 'block-controls',

                popperOptions: {
                  strategy: 'fixed',

                  modifiers: [
                    {
                      name: 'flip',
                      enabled: false,
                    },
                    {
                      name: 'preventOverflow',
                      enabled: false,
                    },
                  ],
                },
              });
            } else {
              popup.setProps({
                getReferenceClientRect: () => getReferenceRect(block),
              });
            }

            popup.show();
          };

          const handleMouseMove = (event: MouseEvent) => {
            if (!editor.isEditable) {
              if (component || popup) {
                destroyControls();
              }

              return;
            }

            // Keep the controls attached to the selected
            // block while the action menu is open.
            if (isMenuOpen) {
              return;
            }

            // Mouse is directly over the controls.
            if (event.target instanceof Node && popup?.popper.contains(event.target)) {
              cancelHide();
              return;
            }

            // Detect the actual hovered block first.
            const block = getHoveredBlock(view, event.target);

            if (block) {
              showControls(block);
              return;
            }

            // Mouse is between the block and the controls.
            if (isInsideHoverArea(event)) {
              cancelHide();
              return;
            }

            scheduleHide();
          };

          const handleWindowBlur = () => {
            hideControls();
          };

          const handleDocumentLeave = () => {
            hideControls();
          };

          document.addEventListener('mousemove', handleMouseMove);

          document.documentElement.addEventListener('mouseleave', handleDocumentLeave);

          window.addEventListener('blur', handleWindowBlur);

          return {
            update: (updatedView, previousState) => {
              if (!editor.isEditable) {
                destroyControls();
                return;
              }

              if (updatedView.state.doc === previousState.doc) {
                return;
              }

              if (isMenuOpen && hoveredBlock) {
                const current = getBlockById(updatedView.state.doc, hoveredBlock.id);

                // The selected block no longer exists.
                if (!current) {
                  destroyControls();
                  return;
                }

                const element = updatedView.nodeDOM(current.blockStart);

                // The selected block no longer has
                // a valid DOM reference.
                if (!(element instanceof HTMLElement)) {
                  destroyControls();
                  return;
                }

                const currentHoveredBlock: HoveredBlock = {
                  id: hoveredBlock.id,
                  position: current.blockStart,
                  element,
                };

                hoveredBlock = currentHoveredBlock;

                popup?.setProps({
                  getReferenceClientRect: () => getReferenceRect(currentHoveredBlock),
                });

                return;
              }

              hideControls();
            },

            destroy: () => {
              document.removeEventListener('mousemove', handleMouseMove);

              document.documentElement.removeEventListener('mouseleave', handleDocumentLeave);

              window.removeEventListener('blur', handleWindowBlur);

              destroyControls();
            },
          };
        },
      }),
    ];
  },
});
