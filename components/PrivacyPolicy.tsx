import React from 'react';
import { CardHeader, CardContent } from './ui';

const PolicySection: React.FC<{ title: string, children: React.ReactNode }> = ({ title, children }) => (
    <div className="mb-6">
        <h3 className="text-xl font-bold text-white mb-2">{title}</h3>
        <div className="space-y-3 text-brand-text-secondary leading-relaxed">{children}</div>
    </div>
);

const PrivacyPolicy: React.FC = () => {
    return (
        <div className="text-sm">
            <CardHeader>Privacy Policy</CardHeader>
            <CardContent className="max-h-[70vh] overflow-y-auto custom-scrollbar">
                <p className="text-xs text-brand-text-secondary mb-6">Last Updated: {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</p>

                <PolicySection title="1. Introduction">
                    <p>Welcome to TradeSignal AI ("we," "our," or "us"). We are committed to protecting your privacy. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use our application (the "Service"). Please read this privacy policy carefully. If you do not agree with the terms of this privacy policy, please do not access the Service.</p>
                </PolicySection>
                
                <PolicySection title="2. Information We Collect">
                    <p>We may collect information about you in a variety of ways. The information we may collect via the Service includes:</p>
                    <div className="pl-4">
                        <h4 className="font-semibold text-white mt-3 mb-1">Personal Data</h4>
                        <p>Personally identifiable information, such as your name, email address, and telephone number, that you voluntarily give to us when you register with the Service.</p>
                        
                        <h4 className="font-semibold text-white mt-3 mb-1">Derivative Data</h4>
                        <p>Information our servers automatically collect when you access the Service, such as your IP address, your browser type, your operating system, your access times, and the pages you have viewed directly before and after accessing the Service.</p>

                        <h4 className="font-semibold text-white mt-3 mb-1">Financial Data</h4>
                        <p>We do not collect or store any financial data, such as credit card numbers. All payment transactions are for demonstration purposes only.</p>

                        <h4 className="font-semibold text-white mt-3 mb-1">Data from Third-Party Services</h4>
                        <p>We may collect information from third-party services, such as Google, if you choose to connect or log in to our Service through such services. This information may include your name, email address, and profile picture as provided by that service.</p>
                        
                        <h4 className="font-semibold text-white mt-3 mb-1">Chart and Image Data</h4>
                        <p>We collect the images of financial charts that you upload for analysis. These images are processed by our AI model and may be temporarily stored for service improvement and debugging purposes.</p>
                    </div>
                </PolicySection>

                <PolicySection title="3. How We Use Your Information">
                    <p>Having accurate information about you permits us to provide you with a smooth, efficient, and customized experience. Specifically, we may use information collected about you via the Service to:</p>
                    <ul className="list-disc pl-5 space-y-2">
                        <li>Create and manage your account.</li>
                        <li>Provide, operate, and maintain our Service.</li>
                        <li>Improve, personalize, and expand our Service.</li>
                        <li>Understand and analyze how you use our Service.</li>
                        <li>Process your transactions and send you related information.</li>
                        <li>Communicate with you, either directly or through one of our partners, for customer service, to provide you with updates and other information relating to the Service.</li>
                        <li>Find and prevent fraud.</li>
                        <li>For compliance purposes, including enforcing our Terms of Service, or other legal rights.</li>
                    </ul>
                </PolicySection>

                <PolicySection title="4. Disclosure of Your Information">
                    <p>We do not share, sell, rent, or trade your personal information with third parties for their commercial purposes.</p>
                    <p>We may share information we have collected about you in certain situations:</p>
                     <ul className="list-disc pl-5 space-y-2">
                        <li><strong>By Law or to Protect Rights:</strong> If we believe the release of information about you is necessary to respond to legal process, to investigate or remedy potential violations of our policies, or to protect the rights, property, and safety of others.</li>
                        <li><strong>Third-Party Service Providers:</strong> We may share your information with third parties that perform services for us or on our behalf, including data analysis, hosting services, and customer service. This includes sharing image and prompt data with our AI model provider (e.g., Google) to facilitate the analysis feature.</li>
                        <li><strong>Business Transfers:</strong> We may share or transfer your information in connection with, or during negotiations of, any merger, sale of company assets, financing, or acquisition of all or a portion of our business to another company.</li>
                    </ul>
                </PolicySection>
                
                <PolicySection title="5. Security of Your Information">
                    <p>We use administrative, technical, and physical security measures to help protect your personal information. While we have taken reasonable steps to secure the personal information you provide to us, please be aware that despite our efforts, no security measures are perfect or impenetrable, and no method of data transmission can be guaranteed against any interception or other type of misuse.</p>
                </PolicySection>
                
                <PolicySection title="6. Your Data Rights">
                    <p>Depending on your location, you may have the following rights regarding your personal data:</p>
                    <ul className="list-disc pl-5 space-y-2">
                        <li>The right to access – You have the right to request copies of your personal data.</li>
                        <li>The right to rectification – You have the right to request that we correct any information you believe is inaccurate.</li>
                        <li>The right to erasure – You have the right to request that we erase your personal data, under certain conditions.</li>
                    </ul>
                    <p>To exercise these rights, please contact us using the contact information provided below.</p>
                </PolicySection>

                <PolicySection title="7. Policy for Children">
                    <p>We do not knowingly solicit information from or market to children under the age of 13. If you become aware of any data we have collected from children under age 13, please contact us using the contact information provided below.</p>
                </PolicySection>

                <PolicySection title="8. Changes to This Privacy Policy">
                    <p>We may update this Privacy Policy from time to time. We will notify you of any changes by posting the new Privacy Policy on this page and updating the "Last Updated" date. You are advised to review this Privacy Policy periodically for any changes.</p>
                </PolicySection>

                <PolicySection title="9. Contact Us">
                    <p>If you have questions or comments about this Privacy Policy, please contact us at: privacy@tradesignal.ai (This is a placeholder email).</p>
                </PolicySection>
            </CardContent>
        </div>
    );
};

export default PrivacyPolicy;
