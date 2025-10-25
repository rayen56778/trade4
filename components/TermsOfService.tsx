import React from 'react';
import { CardHeader, CardContent } from './ui';

const LegalSection: React.FC<{ title: string, children: React.ReactNode }> = ({ title, children }) => (
    <div className="mb-6">
        <h3 className="text-xl font-bold text-white mb-2">{title}</h3>
        <div className="space-y-3 text-brand-text-secondary leading-relaxed">{children}</div>
    </div>
);

const TermsOfService: React.FC = () => {
    return (
        <div className="text-sm">
            <CardHeader>Terms of Service</CardHeader>
            <CardContent className="max-h-[70vh] overflow-y-auto custom-scrollbar">
                <p className="text-xs text-brand-text-secondary mb-4">Last Updated: {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</p>

                <div className="p-4 bg-brand-warning/10 border border-brand-warning/30 text-amber-300 rounded-lg mb-6">
                    <p className="font-bold text-base">IMPORTANT LEGAL DISCLAIMER</p>
                    <p>The following terms and conditions are a template and do not constitute legal advice. You should consult with a qualified legal professional to ensure these terms are appropriate for your specific business, jurisdiction, and use case.</p>
                </div>

                <LegalSection title="1. Acceptance of Terms">
                    <p>By accessing or using the TradeSignal AI application ("Service"), you agree to be bound by these Terms of Service ("Terms"). If you disagree with any part of the terms, you may not access the Service. Your access to and use of the Service is conditioned on your acceptance of and compliance with these Terms. These Terms apply to all visitors, users, and others who access or use the Service.</p>
                </LegalSection>

                <LegalSection title="2. Description of Service">
                    <p>TradeSignal AI is an AI-powered informational tool that analyzes financial market data and charts provided by the user to identify potential trading signals based on technical and fundamental analysis. The Service is provided for informational and educational purposes only.</p>
                    <p className="font-bold text-brand-warning">THE SERVICE DOES NOT PROVIDE FINANCIAL, INVESTMENT, LEGAL, OR TAX ADVICE. TradeSignal AI is not a registered investment advisor, broker-dealer, or financial analyst.</p>
                </LegalSection>

                <LegalSection title="3. NO FINANCIAL ADVICE - HIGH-RISK ACTIVITY">
                    <p>You acknowledge and agree that the content, analysis, signals, and any other information provided by the Service do not constitute financial advice, an offer to sell, or a solicitation of an offer to buy any security, financial product, or instrument. Trading and investing in financial markets is a high-risk activity that can result in the loss of your entire investment. You should not make any investment decision based solely on the information provided by the Service.</p>
                    <p>You are solely responsible for your own investment research and decisions. Before making any investment, you should consult with a qualified financial advisor, legal and tax professionals to assess your financial situation and tolerance for risk. We are not liable for any losses or damages arising from your reliance on information obtained from the Service.</p>
                </LegalSection>
                
                <LegalSection title="4. User Accounts">
                    <p>When you create an account with us, you must provide information that is accurate, complete, and current at all times. Failure to do so constitutes a breach of the Terms, which may result in immediate termination of your account on our Service.</p>
                    <p>You are responsible for safeguarding the password that you use to access the Service and for any activities or actions under your password. You agree not to disclose your password to any third party. You must notify us immediately upon becoming aware of any breach of security or unauthorized use of your account.</p>
                </LegalSection>

                <LegalSection title="5. Subscriptions and Payments">
                     <p>The Service may offer both free and paid ("Pro") subscription tiers. Features and limitations for each tier are subject to change. All payments for Pro subscriptions are for demonstration purposes only within this application and do not represent real financial transactions. No real funds will be charged or collected.</p>
                </LegalSection>

                <LegalSection title="6. Intellectual Property">
                    <p>The Service and its original content, features, and functionality are and will remain the exclusive property of TradeSignal AI and its licensors. The Service is protected by copyright, trademark, and other laws of both the United States and foreign countries. Our trademarks and trade dress may not be used in connection with any product or service without the prior written consent of TradeSignal AI.</p>
                </LegalSection>
                
                <LegalSection title="7. Prohibited Uses">
                    <p>You agree not to use the Service:</p>
                    <ul className="list-disc pl-5 space-y-2">
                        <li>In any way that violates any applicable national or international law or regulation.</li>
                        <li>For the purpose of exploiting, harming, or attempting to exploit or harm minors in any way.</li>
                        <li>To transmit, or procure the sending of, any advertising or promotional material, including any "junk mail", "chain letter," "spam," or any other similar solicitation.</li>
                        <li>To impersonate or attempt to impersonate the Company, a Company employee, another user, or any other person or entity.</li>
                        <li>In any way that infringes upon the rights of others, or in any way is illegal, threatening, fraudulent, or harmful.</li>
                        <li>To engage in any other conduct that restricts or inhibits anyone's use or enjoyment of the Service, or which, as determined by us, may harm or offend the Company or users of the Service or expose them to liability.</li>
                        <li>To decompile, reverse engineer, or otherwise attempt to obtain the source code of the Service.</li>
                        <li>To use any robot, spider, or other automatic device, process, or means to access the Service for any purpose, including monitoring or copying any of the material on the Service.</li>
                    </ul>
                </LegalSection>

                <LegalSection title="8. Disclaimer of Warranties">
                    <p>THE SERVICE IS PROVIDED ON AN "AS IS" AND "AS AVAILABLE" BASIS. THE COMPANY MAKES NO REPRESENTATIONS OR WARRANTIES OF ANY KIND, EXPRESS OR IMPLIED, AS TO THE OPERATION OF THEIR SERVICES, OR THE INFORMATION, CONTENT OR MATERIALS INCLUDED THEREIN. YOU EXPRESSLY AGREE THAT YOUR USE OF THESE SERVICES, THEIR CONTENT, AND ANY SERVICES OR ITEMS OBTAINED FROM US IS AT YOUR SOLE RISK.</p>
                    <p>NEITHER THE COMPANY NOR ANY PERSON ASSOCIATED WITH THE COMPANY MAKES ANY WARRANTY OR REPRESENTATION WITH RESPECT TO THE COMPLETENESS, SECURITY, RELIABILITY, QUALITY, ACCURACY, OR AVAILABILITY OF THE SERVICES. WITHOUT LIMITING THE FOREGOING, NEITHER THE COMPANY NOR ANYONE ASSOCIATED WITH THE COMPANY REPRESENTS OR WARRANTS THAT THE SERVICES, THEIR CONTENT, OR ANY SERVICES OR ITEMS OBTAINED THROUGH THE SERVICES WILL BE ACCURATE, RELIABLE, ERROR-FREE, OR UNINTERRUPTED, THAT DEFECTS WILL BE CORRECTED, OR THAT THE SERVICE OR THE SERVER THAT MAKES IT AVAILABLE ARE FREE OF VIRUSES OR OTHER HARMFUL COMPONENTS.</p>
                </LegalSection>

                <LegalSection title="9. Limitation of Liability">
                    <p>TO THE FULLEST EXTENT PERMITTED BY APPLICABLE LAW, IN NO EVENT WILL TRADESIGNAL AI, ITS AFFILIATES, OR THEIR LICENSORS, SERVICE PROVIDERS, EMPLOYEES, AGENTS, OFFICERS, OR DIRECTORS BE LIABLE FOR DAMAGES OF ANY KIND, UNDER ANY LEGAL THEORY, ARISING OUT OF OR IN CONNECTION WITH YOUR USE, OR INABILITY TO USE, THE SERVICE, INCLUDING ANY DIRECT, INDIRECT, SPECIAL, INCIDENTAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES, INCLUDING BUT NOT LIMITED TO, PERSONAL INJURY, PAIN AND SUFFERING, EMOTIONAL DISTRESS, LOSS OF REVENUE, LOSS OF PROFITS, LOSS OF BUSINESS OR ANTICIPATED SAVINGS, LOSS OF USE, LOSS OF GOODWILL, LOSS OF DATA, AND WHETHER CAUSED BY TORT (INCLUDING NEGLIGENCE), BREACH OF CONTRACT, OR OTHERWISE, EVEN IF FORESEEABLE.</p>
                </LegalSection>

                <LegalSection title="10. Indemnification">
                    <p>You agree to defend, indemnify, and hold harmless TradeSignal AI, its affiliates, licensors, and service providers, and its and their respective officers, directors, employees, contractors, agents, licensors, suppliers, successors, and assigns from and against any claims, liabilities, damages, judgments, awards, losses, costs, expenses, or fees (including reasonable attorneys' fees) arising out of or relating to your violation of these Terms of Service or your use of the Service.</p>
                </LegalSection>
                
                 <LegalSection title="11. Governing Law and Dispute Resolution">
                    <p>These Terms shall be governed by and construed in accordance with the laws of the State of Delaware, without regard to its conflict of law provisions. You agree to binding arbitration for any disputes arising from these Terms or your use of the Service. You also waive your right to participate in a class-action lawsuit or class-wide arbitration.</p>
                </LegalSection>

                <LegalSection title="12. Changes to Terms">
                    <p>We reserve the right, at our sole discretion, to modify or replace these Terms at any time. If a revision is material we will provide at least 30 days' notice prior to any new terms taking effect. What constitutes a material change will be determined at our sole discretion.</p>
                </LegalSection>
                
                <LegalSection title="13. Contact Us">
                    <p>If you have any questions about these Terms, please contact us at: legal@tradesignal.ai (This is a placeholder email).</p>
                </LegalSection>
            </CardContent>
        </div>
    );
};

export default TermsOfService;
