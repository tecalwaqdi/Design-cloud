import React from 'react';
import { Composition, Still } from 'remotion';
import { PackagesApp, PackagesStore, PackagesSys, PackagesWeb } from './Packages';
import { WhatsappTechPhone, WhatsappTechSquare } from './WhatsappBg';
import { AlshaterAd, DURATION } from './Ad';
import { SoftwarePost, SoftwareStory } from './Software';
import { BALADY_DURATION, BaladyAd } from './Balady';
import { ANNUAL_DURATION, AnnualAd } from './Annual';
import { EDITORIAL_DURATION, AnnualEditorialAd } from './AnnualEditorial';
import { SURVEY_DURATION, SurveyAd } from './Survey';
import { TRADEMARK_DURATION, TrademarkAd } from './Trademark';
import { BENEFICIAL_DURATION, BeneficialAd } from './Beneficial';
import { INSPECTION_DURATION, InspectionAd } from './Inspection';
import { LINKING_DURATION, LinkingAd } from './Linking';
import { LAUNCH_DURATION, LaunchAd } from './Launch';
import { NEWYEAR_DURATION, NewYearAd } from './NewYear';

export const Root: React.FC = () => (
  <>
    <Composition id="AlshaterAd" component={AlshaterAd} durationInFrames={DURATION} fps={30} width={1080} height={1920} />
    <Composition id="BaladyAd" component={BaladyAd} durationInFrames={BALADY_DURATION} fps={30} width={1080} height={1920} />
    <Composition id="AnnualAd" component={AnnualAd} durationInFrames={ANNUAL_DURATION} fps={30} width={1080} height={1920} />
    <Composition id="AnnualEditorial" component={AnnualEditorialAd} durationInFrames={EDITORIAL_DURATION} fps={30} width={1080} height={1920} />
    <Composition id="SurveyAd" component={SurveyAd} durationInFrames={SURVEY_DURATION} fps={30} width={1080} height={1920} />
    <Composition id="TrademarkAd" component={TrademarkAd} durationInFrames={TRADEMARK_DURATION} fps={30} width={1080} height={1920} />
    <Composition id="BeneficialAd" component={BeneficialAd} durationInFrames={BENEFICIAL_DURATION} fps={30} width={1080} height={1920} />
    <Composition id="LinkingAd" component={LinkingAd} durationInFrames={LINKING_DURATION} fps={30} width={1080} height={1920} />
    <Composition id="LaunchAd" component={LaunchAd} durationInFrames={LAUNCH_DURATION} fps={30} width={1080} height={1920} />
    <Composition id="NewYearAd" component={NewYearAd} durationInFrames={NEWYEAR_DURATION} fps={30} width={1080} height={1920} />
    <Composition id="InspectionAd" component={InspectionAd} durationInFrames={INSPECTION_DURATION} fps={30} width={1080} height={1920} />
    <Still id="SoftwareStory" component={SoftwareStory} width={1080} height={1920} />
    <Still id="WhatsappTechSquare" component={WhatsappTechSquare} width={1080} height={1080} />
    <Still id="WhatsappTechPhone" component={WhatsappTechPhone} width={1080} height={1920} />
    <Still id="PackagesWeb" component={PackagesWeb} width={1080} height={1350} />
    <Still id="PackagesStore" component={PackagesStore} width={1080} height={1350} />
    <Still id="PackagesApp" component={PackagesApp} width={1080} height={1350} />
    <Still id="PackagesSys" component={PackagesSys} width={1080} height={1350} />
    <Still id="SoftwarePost" component={SoftwarePost} width={1080} height={1350} />
  </>
);
