import { Link } from 'react-router';
import { PAGES } from '@/content/pages';
import { CONTACT_EMAIL } from '@/lib/site';
import Seo from '@/components/Seo';
import PageHeader from '@/components/PageHeader';
import Prose from '@/components/Prose';

const page = PAGES.privacy;
const LAST_UPDATED = 'December 2, 2026';

export default function Privacy() {
    return (
        <div className="flex flex-col">
            <Seo page={page} />
            <PageHeader
                page={page}
                description={
                    <>
                        {page.intro}{' '}
                        <span className="text-foreground font-semibold">
                            Last updated {LAST_UPDATED}.
                        </span>
                    </>
                }
            />

            <Prose className="pt-10">
                <p>
                    Rotations.lol values your privacy and aims to keep things
                    simple. By using the site, you agree to this policy.
                </p>

                <h2>1. Information we collect</h2>
                <p>
                    When you create an account, we collect your email address.
                    It is used for signing in, account management, and wishlist
                    alerts. We also store the items you add to your wishlist so
                    we can tell you when they become available.
                </p>
                <p>
                    We collect basic usage data such as pages visited and
                    general interactions with the site. This is gathered with
                    privacy focused analytics that do not use cookies and is not
                    used to identify you personally.
                </p>

                <h2>2. How we use your information</h2>
                <p>
                    Your email address is used for account actions such as
                    signing in, confirming your account, and resetting your
                    password. It is also used to send an email when an item on
                    your wishlist goes on sale.
                </p>
                <p>
                    Wishlist data powers the core features of the site. Usage
                    data helps us understand how the site is used so we can fix
                    issues, improve performance, and decide what to build next.
                    We never sell your personal information, and your email
                    address is never shared for marketing.
                </p>

                <h2>3. Cookies and browser storage</h2>
                <p>
                    Rotations.lol does not show ads and does not use advertising
                    or tracking cookies.
                </p>
                <p>
                    The site also stores a few settings in your browser, such as
                    your light or dark theme choice and dismissed announcements.
                    These are only read by Rotations.lol and are not used for
                    tracking.
                </p>

                <h2>4. Data security</h2>
                <p>
                    Your data is stored with trusted infrastructure providers
                    for authentication, database hosting, and email delivery. We
                    take reasonable steps to protect your information from
                    unauthorized access, misuse, or disclosure, and we collect
                    only the data needed to run the site.
                </p>

                <h2>5. Sharing of information</h2>
                <p>
                    We do not sell, trade, or transfer your personal information
                    to outside parties. Limited information is processed by
                    services that help run the site, such as authentication,
                    database hosting, email delivery, and analytics providers.
                    These services only process data as needed to perform their
                    function.
                </p>
                <p>
                    We may also disclose information if required by law or to
                    protect the security, integrity, or rights of the site and
                    its users.
                </p>

                <h2>6. Your choices</h2>
                <p>
                    You can choose not to create an account, though some
                    features such as wishlist alerts need one. You can delete
                    your account at any time from the settings page, which
                    removes your email address and wishlist from our systems. To
                    stop receiving alerts, remove items from your wishlist or
                    delete your account.
                </p>

                <h2>7. Changes to this policy</h2>
                <p>
                    We may update this policy to reflect changes to the site or
                    legal requirements. The updated version will be posted here
                    with a new date at the top of the page.
                </p>

                <h2>8. Contact</h2>
                <p>
                    If you have questions about this policy, email{' '}
                    <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>. You
                    can also read our <Link to="/terms">terms of use</Link>.
                </p>
            </Prose>
        </div>
    );
}
