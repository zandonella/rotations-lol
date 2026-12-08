import { PAGES } from '@/content/pages';
import { CONTACT_EMAIL } from '@/lib/site';
import Seo from '@/components/Seo';
import PageHeader from '@/components/PageHeader';
import Prose from '@/components/Prose';

const page = PAGES.terms;
const LAST_UPDATED = 'March 22, 2026';

export default function Terms() {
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
                    By accessing or using Rotations.lol, you agree to these
                    terms.
                </p>

                <h2>1. Use of the site</h2>

                <p>
                    Rotations.lol is provided as a tool to track item rotations
                    and receive notifications. You agree to use the site only
                    for its intended purpose and in a way that does not
                    interfere with its normal operation.
                </p>

                <p>
                    You may not attempt to gain unauthorized access to the site,
                    disrupt its functionality, or use it in a way that could
                    harm the service or other users.
                </p>

                <h2>2. Accounts</h2>

                <p>Some features require an account.</p>
                <p>
                    You are responsible for maintaining the security of your
                    account and for any activity that occurs under it. You
                    should keep your login information private and notify us if
                    you believe your account has been compromised.
                </p>
                <p>
                    We reserve the right to suspend or remove accounts that
                    violate these terms or misuse the service.
                </p>

                <h2>3. Service availability</h2>

                <p>
                    We aim to keep the site available and functioning properly,
                    but we do not guarantee that it will always be available,
                    uninterrupted, or error-free.
                </p>
                <p>
                    The site and its features may change, be updated, or be
                    removed at any time.
                </p>

                <h2>4. Data and accuracy</h2>

                <p>
                    Rotations.lol provides information about item rotations and
                    availability, but we cannot guarantee that all data is
                    always accurate or up to date.
                </p>
                <p>
                    This site operates independently and is not affiliated with
                    or endorsed by Riot Games. All game related content, names,
                    and assets are the property of their respective owners.
                </p>

                <h2>5. Acceptable use</h2>

                <p>
                    When you use the site, you agree that you will not do any of
                    the following.
                </p>

                <ul>
                    <li>Use the site for any unlawful purpose</li>
                    <li>
                        Attempt to access or interfere with systems you are not
                        authorized to use
                    </li>
                    <li>
                        Scrape, collect, or extract data from the site using
                        automated methods
                    </li>
                    <li>
                        Use the site in a way that disrupts its operation or
                        attempts to reproduce or exploit the service without
                        permission
                    </li>
                </ul>

                <p>We may limit or block access if we detect misuse.</p>

                <h2>6. Termination</h2>

                <p>You may stop using the site at any time.</p>
                <p>
                    We may suspend or terminate access to the site or your
                    account if these terms are violated or if the service is
                    being misused.
                </p>

                <h2>7. Limitation of liability</h2>

                <p>
                    Rotations.lol is provided “as is” without warranties of any
                    kind. We are not responsible for any damages or losses
                    resulting from your use of the site or reliance on its
                    information.
                </p>

                <h2>8. Changes to these terms</h2>

                <p>
                    We may update these Terms of Use from time to time. Updated
                    terms will be posted on this page with a new date at the top
                    of the page.
                </p>
                <p>
                    Continued use of the site after changes means you accept the
                    updated terms.
                </p>

                <h2>9. Contact</h2>

                <p>
                    If you have any questions about these Terms of Use, email{' '}
                    <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
                </p>
            </Prose>
        </div>
    );
}
