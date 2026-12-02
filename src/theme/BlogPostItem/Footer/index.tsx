/**
 * Swizzled (wrapped) BlogPostItem/Footer: keeps the original tags/edit/read-more
 * footer and adds the free-routine sign-up under every full blog post.
 */
import React, {type ReactNode} from 'react';
import Footer from '@theme-original/BlogPostItem/Footer';
import type FooterType from '@theme/BlogPostItem/Footer';
import type {WrapperProps} from '@docusaurus/types';
import {useBlogPost} from '@docusaurus/plugin-content-blog/client';
import PostCTA from '@site/src/components/PostCTA';

type Props = WrapperProps<typeof FooterType>;

export default function FooterWrapper(props: Props): ReactNode {
  const {isBlogPostPage} = useBlogPost();
  return (
    <>
      <Footer {...props} />
      {isBlogPostPage && <PostCTA />}
    </>
  );
}
