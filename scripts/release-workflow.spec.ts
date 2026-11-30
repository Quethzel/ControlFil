import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { parse } from 'yaml';

interface Step {
	id?: string;
	if?: string;
	uses?: string;
	with?: Record<string, unknown>;
	env?: Record<string, string>;
	run?: string;
	'continue-on-error'?: boolean;
}

interface Job {
	needs?: string;
	if?: string;
	permissions?: Record<string, string>;
	steps: Step[];
}

const workflow = parse(readFileSync('.github/workflows/release.yml', 'utf8')) as {
	on: object;
	permissions: Record<string, string>;
	jobs: Record<'verify' | 'deploy', Job>;
};
const { verify, deploy } = workflow.jobs;
const releaseValidation = 'node scripts/validate-release.mjs';
const releaseCheckout = {
	ref: '${{ github.sha }}',
	'fetch-depth': 0,
	'persist-credentials': false
};

it('gates OIDC and both deployments on validation and build of the same published release commit', () => {
	expect(workflow.on).toEqual({ release: { types: ['published'] } });
	expect(workflow.permissions).toEqual({ contents: 'read' });
	expect(verify.permissions).toBeUndefined();
	expect(deploy.needs).toBe('verify');
	expect(deploy.if).toBe(
		"${{ github.repository == 'Quethzel/ControlFil' && github.triggering_actor == 'Quethzel' }}"
	);
	for (const job of [verify, deploy]) {
		expect(job.steps[0].uses).toMatch(/^actions\/checkout@/);
		expect(job.steps[0].with).toEqual(releaseCheckout);
	}
	expect(verify.steps.flatMap(({ run }) => (run ? [run.trim()] : []))).toEqual([
		expect.stringContaining(releaseValidation),
		'npm ci',
		'npm run check',
		'npm test',
		'npm run test:firebase',
		'npm run test:hosting',
		'npm run build:deploy'
	]);
	expect(verify.steps.every((step) => !step.if && !step['continue-on-error'])).toBe(true);
	expect(deploy.permissions).toEqual({ contents: 'read', 'id-token': 'write' });
	const validateIndex = deploy.steps.findIndex(({ run }) => run?.includes(releaseValidation));
	const authIndex = deploy.steps.findIndex(({ uses }) =>
		uses?.startsWith('google-github-actions/auth@')
	);
	expect(validateIndex).toBeGreaterThan(0);
	expect(authIndex).toBeGreaterThan(validateIndex);
	expect(deploy.steps[authIndex].with).toMatchObject({
		project_id: 'filbase',
		workload_identity_provider: '${{ vars.FIREBASE_WIF_PROVIDER }}',
		service_account: '${{ vars.FIREBASE_DEPLOY_SERVICE_ACCOUNT }}'
	});
	const rulesIndex = deploy.steps.findIndex(({ id }) => id === 'firestore_rules');
	expect(rulesIndex).toBeGreaterThan(authIndex);
	expect(
		deploy.steps
			.slice(validateIndex, rulesIndex + 1)
			.every((step) => !step.if && !step['continue-on-error'])
	).toBe(true);
});

it('limits deployment to the default database rules and publishes Hosting only after rules succeed', () => {
	const firebaseConfig = JSON.parse(readFileSync('firebase.json', 'utf8'));
	expect(firebaseConfig.firestore).toEqual({ rules: 'firestore.rules' });
	expect(firebaseConfig.hosting.predeploy).toBe('npm run build:deploy');
	const publishSteps = deploy.steps.filter(({ run }) => run?.includes('firebase deploy'));
	expect(publishSteps.map(({ id }) => id)).toEqual(['firestore_rules', 'hosting']);
	const [rules, hosting] = publishSteps;
	expect(rules.run).toBe(
		'npm exec --no -- firebase deploy --only firestore:rules --project filbase --non-interactive'
	);
	expect(hosting.if).toBe("${{ success() && steps.firestore_rules.outcome == 'success' }}");
	expect(hosting['continue-on-error']).toBeUndefined();
	expect(hosting.run?.replace(/[ \t]*\\\n[ \t]*/g, ' ').trim()).toBe(
		'npm exec --no -- firebase deploy --only hosting --project filbase --non-interactive ' +
			'--message "$GITHUB_REF_NAME $GITHUB_SHA (Actions $GITHUB_RUN_ID, intento $GITHUB_RUN_ATTEMPT)"'
	);
	expect(deploy.steps.at(-1)).toMatchObject({
		if: '${{ always() }}',
		env: {
			RULES_RESULT: '${{ steps.firestore_rules.outcome }}',
			HOSTING_RESULT: '${{ steps.hosting.outcome }}'
		}
	});
});
